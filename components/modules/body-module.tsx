"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Camera,
  Check,
  Droplets,
  Dumbbell,
  Footprints,
  Pencil,
  Plus,
  Scale,
  Shield,
  Target,
  Trash2,
  Utensils,
} from "lucide-react";
import { useModuleStore } from "@/hooks/use-module-store";
import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/components/auth/auth-provider";
import { formatMonthDay, getLastNDays, getTodayKey } from "@/lib/date";
import { uid } from "@/lib/services/storage-adapter";
import { createEmptyBody, sanitizeBody } from "@/lib/services/module-schemas";
import { deletePrivatePhoto, uploadPrivatePhoto } from "@/lib/firebase/storage";
import { omitRecordKeys } from "@/lib/firebase/sanitize";
import type {
  BodyState,
  BodyWeightLog,
  FitnessMilestone,
  NutritionNote,
  WalkLog,
  WorkoutLog,
} from "@/types/modules";
import { cn } from "@/lib/utils";
import { ModuleHeader } from "@/components/modules/module-header";
import { TabsBar } from "@/components/ui/tabs-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

type BodyTab = "overview" | "walks" | "workouts" | "nutrition" | "milestones" | "photos";

async function compressImageFile(file: File): Promise<{ dataUrl: string; blob: Blob }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image file."));
      img.onload = () => {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Image processing unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.68);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Could not encode image blob."));
              return;
            }
            resolve({ dataUrl, blob });
          },
          "image/jpeg",
          0.68
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function BodyModule() {
  const { profile } = useProfile();
  const { user, isAuthorized } = useAuth();
  const store = useModuleStore<BodyState>("body", createEmptyBody, sanitizeBody);
  const today = getTodayKey();

  const [tab, setTab] = useState<BodyTab>("overview");
  const [formError, setFormError] = useState<string | null>(null);

  // Weight state
  const [wDate, setWDate] = useState(today);
  const [wKg, setWKg] = useState("");
  const [wNote, setWNote] = useState("");
  const [editingWeightId, setEditingWeightId] = useState<string | null>(null);

  // Water date
  const [waterDate, setWaterDate] = useState(today);

  // Walk state
  const [walkDate, setWalkDate] = useState(today);
  const [walkDur, setWalkDur] = useState("");
  const [walkDist, setWalkDist] = useState("");
  const [walkNote, setWalkNote] = useState("");
  const [editingWalkId, setEditingWalkId] = useState<string | null>(null);

  // Workout state
  const [woDate, setWoDate] = useState(today);
  const [woTitle, setWoTitle] = useState("");
  const [woType, setWoType] = useState<WorkoutLog["type"]>("walking");
  const [woDur, setWoDur] = useState("30");
  const [woIntensity, setWoIntensity] = useState<WorkoutLog["intensity"]>("moderate");
  const [woNotes, setWoNotes] = useState("");
  const [woFilter, setWoFilter] = useState<string>("all");
  const [editingWoId, setEditingWoId] = useState<string | null>(null);

  // Nutrition state
  const [nutDate, setNutDate] = useState(today);
  const [nutMeal, setNutMeal] = useState<NutritionNote["meal"]>("daily");
  const [nutNote, setNutNote] = useState("");
  const [nutProtein, setNutProtein] = useState(false);
  const [nutFilter, setNutFilter] = useState<string>("all");
  const [editingNutId, setEditingNutId] = useState<string | null>(null);

  // Milestone state
  const [msTitle, setMsTitle] = useState("");
  const [msTarget, setMsTarget] = useState("");
  const [msDate, setMsDate] = useState("");
  const [editingMsId, setEditingMsId] = useState<string | null>(null);

  // Photo state
  const [photoDate, setPhotoDate] = useState(today);
  const [photoLabel, setPhotoLabel] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);

  const sortedWeights = useMemo(
    () => [...store.data.weights].sort((a, b) => a.date.localeCompare(b.date)),
    [store.data.weights]
  );

  const latestWeight = sortedWeights[sortedWeights.length - 1] ?? null;
  const firstWeight = sortedWeights[0] ?? null;
  const weightDelta =
    latestWeight && firstWeight && sortedWeights.length > 1
      ? Number((latestWeight.weightKg - firstWeight.weightKg).toFixed(1))
      : null;

  const totalWalkKm = useMemo(
    () => Number(store.data.walks.reduce((s, w) => s + w.distanceKm, 0).toFixed(1)),
    [store.data.walks]
  );
  const totalWalkMin = useMemo(
    () => store.data.walks.reduce((s, w) => s + w.durationMin, 0),
    [store.data.walks]
  );

  const activeWater = store.data.waterLogs[waterDate] ?? {
    date: waterDate,
    liters: 0,
    goalLiters: store.data.waterGoalLiters,
  };

  const filteredWorkouts = useMemo(
    () =>
      store.data.workouts
        .filter((w) => woFilter === "all" || w.type === woFilter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [store.data.workouts, woFilter]
  );

  const filteredNutrition = useMemo(
    () =>
      store.data.nutritionNotes
        .filter((n) => nutFilter === "all" || n.meal === nutFilter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [store.data.nutritionNotes, nutFilter]
  );

  if (store.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  // --- Handlers ---
  const handleSaveWeight = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(wKg);
    if (!wDate || !Number.isFinite(num) || num < 30 || num > 300) {
      setFormError("Enter a valid date and weight between 30 and 300 kg.");
      return;
    }
    const entry: BodyWeightLog = {
      id: editingWeightId ?? uid("wt"),
      date: wDate,
      weightKg: Number(num.toFixed(1)),
      note: wNote.trim() || undefined,
    };
    store.update((prev) => ({
      ...prev,
      weights: editingWeightId
        ? prev.weights.map((x) => (x.id === editingWeightId ? entry : x))
        : [...prev.weights.filter((x) => x.date !== wDate), entry],
    }));
    setWKg("");
    setWNote("");
    setEditingWeightId(null);
    setFormError(null);
  };

  const adjustWater = (delta: number) => {
    store.update((prev) => {
      const current = prev.waterLogs[waterDate]?.liters ?? 0;
      const nextLiters = Math.max(0, Number((current + delta).toFixed(2)));
      const nextWaterLogs =
        nextLiters === 0
          ? omitRecordKeys(prev.waterLogs, [waterDate])
          : {
              ...prev.waterLogs,
              [waterDate]: {
                date: waterDate,
                liters: nextLiters,
                goalLiters: prev.waterGoalLiters,
              },
            };
      return {
        ...prev,
        waterLogs: nextWaterLogs,
      };
    });
  };

  const handleSaveWalk = (e: FormEvent) => {
    e.preventDefault();
    const durationMin = Number(walkDur);
    const distanceKm = Number(walkDist);
    if (!Number.isFinite(durationMin) || durationMin <= 0) {
      setFormError("Enter a valid walking duration in minutes.");
      return;
    }
    if (!Number.isFinite(distanceKm) || distanceKm < 0) {
      setFormError("Enter a valid distance in km.");
      return;
    }
    const item: WalkLog = {
      id: editingWalkId ?? uid("walk"),
      date: walkDate,
      durationMin: Math.round(durationMin),
      distanceKm: Number(distanceKm.toFixed(2)),
      note: walkNote.trim() || undefined,
    };
    store.update((prev) => ({
      ...prev,
      walks: editingWalkId
        ? prev.walks.map((x) => (x.id === editingWalkId ? item : x))
        : [item, ...prev.walks],
    }));
    setWalkDur("");
    setWalkDist("");
    setWalkNote("");
    setEditingWalkId(null);
    setFormError(null);
  };

  const handleSaveWorkout = (e: FormEvent) => {
    e.preventDefault();
    if (!woTitle.trim()) {
      setFormError("Enter a workout title.");
      return;
    }
    const item: WorkoutLog = {
      id: editingWoId ?? uid("wo"),
      date: woDate,
      title: woTitle.trim(),
      type: woType,
      durationMin: Math.max(1, Math.round(Number(woDur) || 30)),
      intensity: woIntensity,
      notes: woNotes.trim() || undefined,
    };
    store.update((prev) => ({
      ...prev,
      workouts: editingWoId
        ? prev.workouts.map((x) => (x.id === editingWoId ? item : x))
        : [item, ...prev.workouts],
    }));
    setWoTitle("");
    setWoDur("30");
    setWoNotes("");
    setEditingWoId(null);
    setFormError(null);
  };

  const handleSaveNutrition = (e: FormEvent) => {
    e.preventDefault();
    if (!nutNote.trim()) {
      setFormError("Write a nutrition note before saving.");
      return;
    }
    const item: NutritionNote = {
      id: editingNutId ?? uid("nut"),
      date: nutDate,
      meal: nutMeal,
      note: nutNote.trim(),
      proteinFocus: nutProtein,
    };
    store.update((prev) => ({
      ...prev,
      nutritionNotes: editingNutId
        ? prev.nutritionNotes.map((x) => (x.id === editingNutId ? item : x))
        : [item, ...prev.nutritionNotes],
    }));
    setNutNote("");
    setNutProtein(false);
    setEditingNutId(null);
    setFormError(null);
  };

  const handleSaveMilestone = (e: FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim() || !msTarget.trim()) {
      setFormError("Enter a milestone title and target.");
      return;
    }
    const item: FitnessMilestone = {
      id: editingMsId ?? uid("ms"),
      title: msTitle.trim(),
      targetValue: msTarget.trim(),
      targetDate: msDate || undefined,
      completed: editingMsId
        ? store.data.milestones.find((m) => m.id === editingMsId)?.completed ?? false
        : false,
    };
    store.update((prev) => ({
      ...prev,
      milestones: editingMsId
        ? prev.milestones.map((x) => (x.id === editingMsId ? item : x))
        : [item, ...prev.milestones],
    }));
    setMsTitle("");
    setMsTarget("");
    setMsDate("");
    setEditingMsId(null);
    setFormError(null);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError("Image must be under 10 MB.");
      return;
    }
    setPhotoUploading(true);
    setFormError(null);
    try {
      const { dataUrl, blob } = await compressImageFile(file);
      const photoId = uid("photo");
      const label = photoLabel.trim() || `Check-in ${formatMonthDay(photoDate)}`;

      // Prefer private Firebase Storage when authenticated & online (avoids 1 MiB Firestore doc cap)
      if (user && isAuthorized && typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const uploaded = await uploadPrivatePhoto(user.uid, photoId, blob);
          store.update((prev) => ({
            ...prev,
            photos: [
              {
                id: photoId,
                date: photoDate,
                label,
                storagePath: uploaded.storagePath,
                downloadUrl: uploaded.downloadUrl,
              },
              ...prev.photos,
            ],
          }));
          setPhotoLabel("");
          return;
        } catch {
          // Gracefully fall back to local compressed preview if Storage isn't enabled yet
        }
      }

      const existingBytes = store.data.photos.reduce(
        (sum, p) => sum + (p.dataUrl?.length ?? 0),
        0
      );
      if (existingBytes + dataUrl.length > 750_000) {
        setFormError(
          "Local photo cap reached (~750 KB). Enable Firebase Storage or delete an older photo."
        );
        return;
      }
      store.update((prev) => ({
        ...prev,
        photos: [
          {
            id: photoId,
            date: photoDate,
            label,
            dataUrl,
          },
          ...prev.photos,
        ],
      }));
      setPhotoLabel("");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not process photo.");
    } finally {
      setPhotoUploading(false);
      e.target.value = "";
    }
  };

  const waterPct = Math.min(
    100,
    Math.round((activeWater.liters / Math.max(0.5, store.data.waterGoalLiters)) * 100)
  );

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon="activity"
        badgeText="A · BODY"
        title="Body & Fitness"
        description="Walking-first conditioning, weight trends, water intake, nutrition notes, milestones, and private check-in photos."
        source={store.source}
        error={store.error ?? formError}
      />

      {/* KPI Summary Strip */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-muted">Latest Weight</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {latestWeight ? `${latestWeight.weightKg} kg` : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
            {weightDelta !== null
              ? `${weightDelta > 0 ? "+" : ""}${weightDelta} kg total`
              : `Baseline: ${profile.currentWeightKg} kg`}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Walking Logged</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {totalWalkKm} km
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
            {totalWalkMin} min · {store.data.walks.length} walks
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Water Today</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {(store.data.waterLogs[today]?.liters ?? 0).toFixed(2)} L
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
            Goal: {store.data.waterGoalLiters} L/day
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Milestones Done</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {store.data.milestones.filter((m) => m.completed).length}/{store.data.milestones.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">
            {store.data.workouts.length} workouts logged
          </p>
        </Card>
      </div>

      <TabsBar<BodyTab>
        ariaLabel="Body module sections"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setFormError(null);
        }}
        tabs={[
          { id: "overview", label: "Weight & Water", count: sortedWeights.length },
          { id: "walks", label: "Walking", count: store.data.walks.length },
          { id: "workouts", label: "Workouts", count: store.data.workouts.length },
          { id: "nutrition", label: "Nutrition", count: store.data.nutritionNotes.length },
          { id: "milestones", label: "Milestones", count: store.data.milestones.length },
          { id: "photos", label: "Private Photos", count: store.data.photos.length },
        ]}
      />

      {tab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-accent" />
                Weight Log & Trend
              </CardTitle>
              <CardDescription>
                One clean weigh-in per date. Updates automatically in the trend chart.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={handleSaveWeight}
                className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-border bg-surface p-3.5 items-end"
              >
                <div className="space-y-1">
                  <Label htmlFor="b-wdate">Date</Label>
                  <Input id="b-wdate" type="date" max={today} value={wDate} onChange={(e) => setWDate(e.target.value)} className="h-9 text-xs" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="b-wkg">Weight (kg)</Label>
                  <Input id="b-wkg" type="number" step="0.1" min={30} max={300} placeholder={`${profile.currentWeightKg}`} value={wKg} onChange={(e) => setWKg(e.target.value)} className="h-9 text-xs" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="b-wnote">Note (optional)</Label>
                  <Input id="b-wnote" placeholder="Morning fasted" value={wNote} onChange={(e) => setWNote(e.target.value)} className="h-9 text-xs" />
                </div>
                <Button type="submit" size="sm" className="h-9">
                  {editingWeightId ? "Update" : "Log weight"}
                </Button>
              </form>

              {sortedWeights.length === 0 ? (
                <EmptyState
                  icon={<Scale className="h-4 w-4" />}
                  title="No weigh-ins recorded"
                  description="Log your first real weigh-in above to start plotting your trend chart."
                />
              ) : (
                <>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sortedWeights.map((w) => ({ label: formatMonthDay(w.date), kg: w.weightKg }))} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                        <defs>
                          <linearGradient id="bodyWeightFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#A3FF65" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#A3FF65" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#232A26" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#66736B", fontSize: 11 }} />
                        <YAxis domain={["dataMin - 2", "dataMax + 2"]} axisLine={false} tickLine={false} tick={{ fill: "#66736B", fontSize: 11 }} width={42} />
                        <Tooltip contentStyle={{ backgroundColor: "#1A211D", border: "1px solid #2E3832", borderRadius: "12px", fontSize: "12px", color: "#F2F5F3" }} formatter={(v) => [`${v} kg`, "Weight"]} />
                        <Area type="monotone" dataKey="kg" stroke="#A3FF65" strokeWidth={2} fill="url(#bodyWeightFill)" dot={{ r: 3.5, fill: "#A3FF65", stroke: "#090B0A", strokeWidth: 2 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                    {[...sortedWeights].reverse().map((entry) => (
                      <li key={entry.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
                        <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <span className="font-mono text-muted">{entry.date}</span>
                          <span className="font-semibold text-foreground tabular-nums">{entry.weightKg} kg</span>
                          {entry.note && <span className="truncate text-muted-subtle">· {entry.note}</span>}
                        </div>
                        <div className="flex gap-1">
                          <button type="button" aria-label="Edit weight" onClick={() => { setEditingWeightId(entry.id); setWDate(entry.date); setWKg(String(entry.weightKg)); setWNote(entry.note ?? ""); }} className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" aria-label="Delete weight" onClick={() => store.update((p) => ({ ...p, weights: p.weights.filter((x) => x.id !== entry.id) }))} className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </CardContent>
          </Card>

          {/* Water Intake Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-accent" />
                Water Intake
              </CardTitle>
              <CardDescription>Daily hydration tracker with editable target.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Input type="date" max={today} value={waterDate} onChange={(e) => setWaterDate(e.target.value)} className="h-9 flex-1 min-w-[140px] text-xs" aria-label="Water intake date" />
                <div className="flex items-center gap-1.5 text-xs text-muted shrink-0">
                  <span>Goal</span>
                  <Input
                    type="number"
                    step="0.5"
                    min={0.5}
                    max={8}
                    value={store.data.waterGoalLiters}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val >= 0.5 && val <= 8) {
                        store.update((p) => ({ ...p, waterGoalLiters: val }));
                      }
                    }}
                    className="h-9 w-16 text-xs text-center"
                    aria-label="Daily water goal in liters"
                  />
                  <span>L</span>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface p-4 text-center space-y-3">
                <p className="text-3xl font-semibold text-foreground tabular-nums">
                  {activeWater.liters.toFixed(2)}{" "}
                  <span className="text-sm font-normal text-muted-subtle">/ {store.data.waterGoalLiters} L</span>
                </p>
                <div className="h-2 w-full overflow-hidden rounded-full bg-card-elevated">
                  <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${waterPct}%` }} />
                </div>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  <Button type="button" variant="outline" size="sm" onClick={() => adjustWater(-0.25)}>−250ml</Button>
                  <Button type="button" variant="secondary" size="sm" onClick={() => adjustWater(0.25)}>+250ml</Button>
                  <Button type="button" size="sm" onClick={() => adjustWater(0.5)}>+500ml</Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-subtle">Last 7 days</p>
                <div className="grid grid-cols-7 gap-1">
                  {getLastNDays(today, 7).map((d) => {
                    const l = store.data.waterLogs[d]?.liters ?? 0;
                    const hit = l >= store.data.waterGoalLiters;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setWaterDate(d)}
                        className={cn(
                          "rounded-lg border py-1.5 text-center text-[10px] cursor-pointer",
                          d === waterDate
                            ? "border-accent/50 bg-accent-soft text-accent"
                            : hit
                            ? "border-accent/25 bg-surface text-foreground"
                            : "border-border bg-surface text-muted-subtle"
                        )}
                      >
                        <div className="tabular-nums font-semibold">{d.slice(8)}</div>
                        <div className="tabular-nums">{l > 0 ? `${l.toFixed(1)}` : "—"}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "walks" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Footprints className="h-4 w-4 text-accent" />
              Walking Log
            </CardTitle>
            <CardDescription>Duration, distance, and consistency history.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveWalk} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-border bg-surface p-3.5 items-end">
              <div className="space-y-1">
                <Label htmlFor="walk-date">Date</Label>
                <Input id="walk-date" type="date" max={today} value={walkDate} onChange={(e) => setWalkDate(e.target.value)} className="h-9 text-xs" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="walk-dur">Duration (min)</Label>
                <Input id="walk-dur" type="number" min={1} placeholder="30" value={walkDur} onChange={(e) => setWalkDur(e.target.value)} className="h-9 text-xs" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="walk-dist">Distance (km)</Label>
                <Input id="walk-dist" type="number" step="0.1" min={0} placeholder="2.5" value={walkDist} onChange={(e) => setWalkDist(e.target.value)} className="h-9 text-xs" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="walk-note">Note</Label>
                <Input id="walk-note" placeholder="Evening walk" value={walkNote} onChange={(e) => setWalkNote(e.target.value)} className="h-9 text-xs" />
              </div>
              <Button type="submit" size="sm" className="h-9">
                <Plus className="h-3.5 w-3.5" />
                {editingWalkId ? "Update" : "Log walk"}
              </Button>
            </form>

            {store.data.walks.length === 0 ? (
              <EmptyState icon={<Footprints className="h-4 w-4" />} title="No walks logged yet" description="Record your first walk above to track duration and total distance." />
            ) : (
              <ul className="space-y-2">
                {[...store.data.walks].sort((a, b) => b.date.localeCompare(a.date)).map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div>
                      <p className="text-sm font-medium text-foreground tabular-nums">
                        {w.durationMin} min · {w.distanceKm} km
                        {w.distanceKm > 0 && (
                          <span className="ml-2 text-xs font-normal text-accent">
                            ({(w.durationMin / w.distanceKm).toFixed(1)} min/km)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-subtle">
                        {formatMonthDay(w.date)}{w.note ? ` · ${w.note}` : ""}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit walk" onClick={() => { setEditingWalkId(w.id); setWalkDate(w.date); setWalkDur(String(w.durationMin)); setWalkDist(String(w.distanceKm)); setWalkNote(w.note ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete walk" onClick={() => store.update((p) => ({ ...p, walks: p.walks.filter((x) => x.id !== w.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "workouts" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Dumbbell className="h-4 w-4 text-accent" />
                Workout History
              </CardTitle>
              <CardDescription>Log walking sessions, bodyweight, strength, or mobility work.</CardDescription>
            </div>
            <select aria-label="Filter workouts by type" value={woFilter} onChange={(e) => setWoFilter(e.target.value)} className="h-9 rounded-xl border border-border bg-surface px-3 text-xs text-foreground">
              <option value="all">All types</option>
              <option value="walking">Walking</option>
              <option value="strength">Strength</option>
              <option value="mobility">Mobility</option>
              <option value="cardio">Cardio</option>
              <option value="sports">Sports</option>
            </select>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveWorkout} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <Input placeholder="Workout title" value={woTitle} onChange={(e) => setWoTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
                <Input type="date" max={today} value={woDate} onChange={(e) => setWoDate(e.target.value)} className="h-9 text-xs" />
                <Input type="number" min={1} placeholder="Minutes" value={woDur} onChange={(e) => setWoDur(e.target.value)} className="h-9 text-xs" />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <select value={woType} onChange={(e) => setWoType(e.target.value as WorkoutLog["type"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                  <option value="walking">Walking</option>
                  <option value="strength">Strength</option>
                  <option value="mobility">Mobility</option>
                  <option value="cardio">Cardio</option>
                  <option value="sports">Sports</option>
                </select>
                <select value={woIntensity} onChange={(e) => setWoIntensity(e.target.value as WorkoutLog["intensity"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                  <option value="light">Light</option>
                  <option value="moderate">Moderate</option>
                  <option value="hard">Hard</option>
                </select>
                <Input placeholder="Notes (optional)" value={woNotes} onChange={(e) => setWoNotes(e.target.value)} className="h-9 text-xs" />
                <Button type="submit" size="sm" className="h-9">{editingWoId ? "Update" : "Add workout"}</Button>
              </div>
            </form>

            {filteredWorkouts.length === 0 ? (
              <EmptyState icon={<Dumbbell className="h-4 w-4" />} title="No workouts match" description="Log a workout above or clear the type filter." />
            ) : (
              <ul className="space-y-2">
                {filteredWorkouts.map((wo) => (
                  <li key={wo.id} className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">{wo.title}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-subtle">
                        <Badge variant="subtle">{wo.type}</Badge>
                        <Badge variant={wo.intensity === "hard" ? "accent" : "default"}>{wo.intensity}</Badge>
                        <span className="tabular-nums">{wo.durationMin} min</span>
                        <span>· {formatMonthDay(wo.date)}</span>
                      </div>
                      {wo.notes && <p className="text-xs text-muted">{wo.notes}</p>}
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit workout" onClick={() => { setEditingWoId(wo.id); setWoTitle(wo.title); setWoDate(wo.date); setWoType(wo.type); setWoDur(String(wo.durationMin)); setWoIntensity(wo.intensity); setWoNotes(wo.notes ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete workout" onClick={() => store.update((p) => ({ ...p, workouts: p.workouts.filter((x) => x.id !== wo.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "nutrition" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Utensils className="h-4 w-4 text-accent" />
                Nutrition Notes
              </CardTitle>
              <CardDescription>Simple, realistic food and protein awareness notes.</CardDescription>
            </div>
            <select aria-label="Filter nutrition notes by meal" value={nutFilter} onChange={(e) => setNutFilter(e.target.value)} className="h-9 rounded-xl border border-border bg-surface px-3 text-xs text-foreground">
              <option value="all">All meals</option>
              <option value="daily">Daily summary</option>
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveNutrition} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input type="date" max={today} value={nutDate} onChange={(e) => setNutDate(e.target.value)} className="h-9 text-xs" />
                <select value={nutMeal} onChange={(e) => setNutMeal(e.target.value as NutritionNote["meal"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                  <option value="daily">Daily summary</option>
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snack</option>
                </select>
                <label className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 h-9 text-xs text-muted cursor-pointer">
                  <input type="checkbox" checked={nutProtein} onChange={(e) => setNutProtein(e.target.checked)} className="accent-[#A3FF65]" />
                  Protein priority hit
                </label>
              </div>
              <Textarea placeholder="What did you eat? Any wins or cravings to notice?" value={nutNote} onChange={(e) => setNutNote(e.target.value)} className="min-h-[72px] text-xs" required />
              <div className="flex justify-end">
                <Button type="submit" size="sm">{editingNutId ? "Update note" : "Save note"}</Button>
              </div>
            </form>

            {filteredNutrition.length === 0 ? (
              <EmptyState icon={<Utensils className="h-4 w-4" />} title="No nutrition notes yet" description="Keep simple meal notes to spot patterns without obsessive tracking." />
            ) : (
              <ul className="space-y-2">
                {filteredNutrition.map((n) => (
                  <li key={n.id} className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="subtle">{n.meal}</Badge>
                        {n.proteinFocus && <Badge variant="accent">Protein focused</Badge>}
                        <span className="text-[11px] text-muted-subtle">{formatMonthDay(n.date)}</span>
                      </div>
                      <p className="text-sm text-foreground">{n.note}</p>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit nutrition note" onClick={() => { setEditingNutId(n.id); setNutDate(n.date); setNutMeal(n.meal); setNutNote(n.note); setNutProtein(n.proteinFocus); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete nutrition note" onClick={() => store.update((p) => ({ ...p, nutritionNotes: p.nutritionNotes.filter((x) => x.id !== n.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "milestones" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4 text-accent" />
              Fitness Milestones
            </CardTitle>
            <CardDescription>Break your lean athletic goal into clear, achievable checkpoints.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveMilestone} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-border bg-surface p-3.5 items-end">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="ms-title">Milestone</Label>
                <Input id="ms-title" placeholder="e.g., First 30-day walking streak" value={msTitle} onChange={(e) => setMsTitle(e.target.value)} className="h-9 text-xs" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ms-target">Target</Label>
                <Input id="ms-target" placeholder="e.g., 100 kg or 30 days" value={msTarget} onChange={(e) => setMsTarget(e.target.value)} className="h-9 text-xs" required />
              </div>
              <Button type="submit" size="sm" className="h-9">{editingMsId ? "Update" : "Add milestone"}</Button>
            </form>

            {store.data.milestones.length === 0 ? (
              <EmptyState icon={<Target className="h-4 w-4" />} title="No milestones set yet" description="Define realistic physical checkpoints (like first 5 kg down or 7k daily steps)." />
            ) : (
              <ul className="space-y-2">
                {store.data.milestones.map((m) => (
                  <li key={m.id} className={cn("flex items-center justify-between gap-3 rounded-xl border p-3.5", m.completed ? "border-accent/30 bg-accent-soft/50" : "border-border bg-surface")}>
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => store.update((p) => ({ ...p, milestones: p.milestones.map((x) => (x.id === m.id ? { ...x, completed: !x.completed, completedAt: !x.completed ? today : undefined } : x)) }))}
                        aria-label={`Toggle milestone ${m.title}`}
                        className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer", m.completed ? "border-accent bg-accent text-accent-foreground" : "border-border-strong bg-card")}
                      >
                        {m.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>
                      <div className="min-w-0">
                        <p className={cn("truncate text-sm font-medium", m.completed ? "text-foreground" : "text-muted")}>{m.title}</p>
                        <p className="text-xs text-muted-subtle">Target: {m.targetValue}{m.completedAt ? ` · Achieved ${formatMonthDay(m.completedAt)}` : ""}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit milestone" onClick={() => { setEditingMsId(m.id); setMsTitle(m.title); setMsTarget(m.targetValue); setMsDate(m.targetDate ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete milestone" onClick={() => store.update((p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "photos" && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-accent" />
                  Private Progress Photos
                </CardTitle>
                <CardDescription>Optional visual check-ins compressed and stored strictly on this device.</CardDescription>
              </div>
              <Badge variant="accent">
                <Shield className="h-3 w-3" />
                Private · Local Only
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2.5 sm:grid-cols-3 rounded-xl border border-border bg-surface p-3.5 items-end">
              <div className="space-y-1">
                <Label htmlFor="ph-date">Check-in Date</Label>
                <Input id="ph-date" type="date" max={today} value={photoDate} onChange={(e) => setPhotoDate(e.target.value)} className="h-9 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ph-label">Label</Label>
                <Input id="ph-label" placeholder="e.g., Week 1 Front" value={photoLabel} onChange={(e) => setPhotoLabel(e.target.value)} className="h-9 text-xs" />
              </div>
              <label className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover cursor-pointer">
                <Camera className="h-3.5 w-3.5" />
                {photoUploading ? "Saving..." : "Add Private Photo"}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" disabled={photoUploading} />
              </label>
            </div>

            {store.data.photos.length === 0 ? (
              <EmptyState icon={<Camera className="h-4 w-4" />} title="No check-in photos added" description="Photos are completely optional and never leave this browser until you configure private Firebase Storage." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {store.data.photos.map((photo) => {
                  const src = photo.downloadUrl ?? photo.dataUrl ?? "";
                  return (
                    <div key={photo.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                      {src && <img src={src} alt={photo.label} className="h-56 w-full object-cover" />}
                      <div className="flex items-center justify-between gap-2 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-foreground">{photo.label}</p>
                          <p className="text-[11px] text-muted-subtle">
                            {formatMonthDay(photo.date)} · {photo.storagePath ? "Cloud" : "Local"}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete photo ${photo.label}`}
                          onClick={() => {
                            if (photo.storagePath) {
                              void deletePrivatePhoto(photo.storagePath).catch(() => {});
                            }
                            store.update((p) => ({
                              ...p,
                              photos: p.photos.filter((x) => x.id !== photo.id),
                            }));
                          }}
                          className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
