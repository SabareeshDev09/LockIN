"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  BookOpen,
  Check,
  ClipboardCheck,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Trash2,
} from "lucide-react";
import { useModuleStore } from "@/hooks/use-module-store";
import { formatMonthDay, getTodayKey } from "@/lib/date";
import { createEmptyRoutines, sanitizeRoutines } from "@/lib/services/module-schemas";
import { uid } from "@/lib/services/storage-adapter";
import { omitRecordKeys } from "@/lib/firebase/sanitize";
import type {
  PersonalPrinciple,
  RoutineBlock,
  RoutineStep,
  RoutinesState,
  WeeklyReviewEntry,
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

type RoutinesTab = "blueprints" | "reviews" | "principles";

const BLOCK_META: Record<
  RoutineBlock,
  { label: string; description: string; icon: typeof Sun }
> = {
  morning: {
    label: "Morning Launch",
    description: "Start the day intentionally without scrolling.",
    icon: Sunrise,
  },
  college: {
    label: "College-Day Reset",
    description: "Transition cleanly after SRM classes into evening focus.",
    icon: Sun,
  },
  bedtime: {
    label: "Early-Bedtime Wind-down",
    description: "Protect deep sleep and next-day discipline.",
    icon: Moon,
  },
};

const STARTER_STEPS: ReadonlyArray<{ block: RoutineBlock; title: string; timeHint: string }> = [
  { block: "morning", title: "Drink a full glass of water before checking phone", timeHint: "06:30" },
  { block: "morning", title: "Review top 3 priorities in LOCK IN", timeHint: "06:45" },
  { block: "college", title: "30-minute walk to reset energy", timeHint: "17:30" },
  { block: "bedtime", title: "Pack bag & set tomorrow's first task", timeHint: "21:45" },
  { block: "bedtime", title: "Screens away & lights dim", timeHint: "22:15" },
];

export function RoutinesModule() {
  const store = useModuleStore<RoutinesState>(
    "routines",
    createEmptyRoutines,
    sanitizeRoutines
  );
  const today = getTodayKey();

  const [tab, setTab] = useState<RoutinesTab>("blueprints");
  const [selectedDate, setSelectedDate] = useState(today);
  const [formError, setFormError] = useState<string | null>(null);

  // Blueprint step form
  const [stepBlock, setStepBlock] = useState<RoutineBlock>("morning");
  const [stepTitle, setStepTitle] = useState("");
  const [stepTime, setStepTime] = useState("");
  const [editingStepId, setEditingStepId] = useState<string | null>(null);

  // Weekly review form
  const [revDate, setRevDate] = useState(today);
  const [revWin, setRevWin] = useState("");
  const [revBottleneck, setRevBottleneck] = useState("");
  const [revAdjust, setRevAdjust] = useState("");
  const [revRating, setRevRating] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [editingRevId, setEditingRevId] = useState<string | null>(null);

  // Principles form
  const [prTitle, setPrTitle] = useState("");
  const [prNote, setPrNote] = useState("");
  const [prCat, setPrCat] = useState<PersonalPrinciple["category"]>("discipline");
  const [prFilter, setPrFilter] = useState("all");
  const [editingPrId, setEditingPrId] = useState<string | null>(null);

  const completedSet = useMemo(
    () => new Set(store.data.completionLogs[selectedDate] ?? []),
    [store.data.completionLogs, selectedDate]
  );

  const filteredPrinciples = useMemo(
    () =>
      store.data.principles.filter(
        (p) => prFilter === "all" || p.category === prFilter
      ),
    [store.data.principles, prFilter]
  );

  const doneCount = store.data.steps.filter((s) => completedSet.has(s.id)).length;
  const completionPct =
    store.data.steps.length > 0
      ? Math.round((doneCount / store.data.steps.length) * 100)
      : null;

  if (store.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const handleSaveStep = (e: FormEvent) => {
    e.preventDefault();
    if (!stepTitle.trim()) {
      setFormError("Enter a routine step.");
      return;
    }
    const item: RoutineStep = {
      id: editingStepId ?? uid("rstep"),
      block: stepBlock,
      title: stepTitle.trim(),
      timeHint: stepTime.trim() || undefined,
      createdAt: today,
    };
    store.update((p) => ({
      ...p,
      steps: editingStepId
        ? p.steps.map((s) => (s.id === editingStepId ? item : s))
        : [...p.steps, item],
    }));
    setStepTitle("");
    setStepTime("");
    setEditingStepId(null);
    setFormError(null);
  };

  const toggleStep = (stepId: string) => {
    store.update((p) => {
      const current = p.completionLogs[selectedDate] ?? [];
      const next = current.includes(stepId)
        ? current.filter((id) => id !== stepId)
        : [...current, stepId];
      return {
        ...p,
        completionLogs:
          next.length === 0
            ? omitRecordKeys(p.completionLogs, [selectedDate])
            : { ...p.completionLogs, [selectedDate]: next },
      };
    });
  };

  const deleteStep = (stepId: string) => {
    store.update((p) => {
      const cleanedLogs: Record<string, string[]> = {};
      for (const [date, ids] of Object.entries(p.completionLogs)) {
        const filtered = ids.filter((id) => id !== stepId);
        if (filtered.length > 0) cleanedLogs[date] = filtered;
      }
      return {
        ...p,
        steps: p.steps.filter((s) => s.id !== stepId),
        completionLogs: cleanedLogs,
      };
    });
  };

  const addStarterRoutine = () => {
    store.update((p) => {
      const existing = new Set(p.steps.map((s) => s.title.toLowerCase()));
      const additions = STARTER_STEPS.filter(
        (t) => !existing.has(t.title.toLowerCase())
      ).map((t) => ({
        id: uid("rstep"),
        block: t.block,
        title: t.title,
        timeHint: t.timeHint,
        createdAt: today,
      }));
      return additions.length === 0 ? p : { ...p, steps: [...p.steps, ...additions] };
    });
  };

  const handleSaveReview = (e: FormEvent) => {
    e.preventDefault();
    if (!revWin.trim() || !revNextSafe(revAdjust)) {
      setFormError("Fill in at least your biggest win and next adjustment.");
      return;
    }
    const item: WeeklyReviewEntry = {
      id: editingRevId ?? uid("wrev"),
      weekDate: revDate,
      biggestWin: revWin.trim(),
      bottleneck: revBottleneck.trim() || "None noted",
      nextAdjustment: revAdjust.trim(),
      rating: revRating,
      updatedAt: new Date().toISOString(),
    };
    store.update((p) => ({
      ...p,
      weeklyReviews: editingRevId
        ? p.weeklyReviews.map((x) => (x.id === editingRevId ? item : x))
        : [item, ...p.weeklyReviews].sort((a, b) => b.weekDate.localeCompare(a.weekDate)),
    }));
    setRevWin("");
    setRevBottleneck("");
    setRevAdjust("");
    setRevRating(3);
    setEditingRevId(null);
    setFormError(null);
  };

  const handleSavePrinciple = (e: FormEvent) => {
    e.preventDefault();
    if (!prTitle.trim() || !prNote.trim()) {
      setFormError("Enter both a principle title and note.");
      return;
    }
    const item: PersonalPrinciple = {
      id: editingPrId ?? uid("prin"),
      title: prTitle.trim(),
      note: prNote.trim(),
      category: prCat,
      createdAt: today,
    };
    store.update((p) => ({
      ...p,
      principles: editingPrId
        ? p.principles.map((x) => (x.id === editingPrId ? item : x))
        : [item, ...p.principles],
    }));
    setPrTitle("");
    setPrNote("");
    setEditingPrId(null);
    setFormError(null);
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon="sunrise"
        badgeText="G · ROUTINES"
        title="Routines & Growth"
        description="Anchor mornings, college-day resets, early bedtimes, weekly review rituals, and personal operating principles."
        source={store.source}
        error={store.error ?? formError}
      />

      {/* KPI Strip */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-muted">Routine Steps</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {store.data.steps.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">
            Across 3 daily blocks
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Completion ({formatMonthDay(selectedDate)})</p>
          <p className="mt-1.5 text-xl font-semibold text-accent tabular-nums">
            {completionPct !== null ? `${completionPct}%` : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
            {doneCount}/{store.data.steps.length} checked off
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Weekly Reviews</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {store.data.weeklyReviews.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">Saved reflections</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Principles</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {store.data.principles.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">Personal rules & notes</p>
        </Card>
      </div>

      <TabsBar<RoutinesTab>
        ariaLabel="Routines sections"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setFormError(null);
        }}
        tabs={[
          { id: "blueprints", label: "Daily Blueprints", count: store.data.steps.length },
          { id: "reviews", label: "Weekly Reviews", count: store.data.weeklyReviews.length },
          { id: "principles", label: "Principles & Notes", count: store.data.principles.length },
        ]}
      />

      {tab === "blueprints" && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
              <div>
                <CardTitle>Add or Edit Routine Step</CardTitle>
                <CardDescription>Keep routines tiny and repeatable so you hit them even on tired days.</CardDescription>
              </div>
              <Input
                type="date"
                max={today}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Routine check-in date"
                className="h-9 w-full sm:w-40 text-xs"
              />
            </CardHeader>
            <CardContent className="space-y-3">
              <form
                onSubmit={handleSaveStep}
                className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-border bg-surface p-3.5 items-end"
              >
                <select
                  aria-label="Routine block"
                  value={stepBlock}
                  onChange={(e) => setStepBlock(e.target.value as RoutineBlock)}
                  className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                >
                  <option value="morning">Morning Launch</option>
                  <option value="college">College-Day Reset</option>
                  <option value="bedtime">Early-Bedtime</option>
                </select>
                <Input
                  placeholder="Step (e.g., Pack bag for SRM)"
                  value={stepTitle}
                  onChange={(e) => setStepTitle(e.target.value)}
                  className="h-9 text-xs sm:col-span-2"
                  required
                />
                <Input
                  type="time"
                  aria-label="Suggested time"
                  value={stepTime}
                  onChange={(e) => setStepTime(e.target.value)}
                  className="h-9 text-xs"
                />
                <Button type="submit" size="sm" className="h-9">
                  <Plus className="h-3.5 w-3.5" />
                  {editingStepId ? "Update" : "Add step"}
                </Button>
              </form>

              {store.data.steps.length === 0 && (
                <EmptyState
                  icon={<Sunrise className="h-4 w-4" />}
                  title="No routine steps configured yet"
                  description="Add your own steps above or load 5 suggested starter anchors (all unchecked)."
                  action={
                    <Button type="button" variant="secondary" size="sm" onClick={addStarterRoutine}>
                      <Sparkles className="h-3.5 w-3.5 text-accent" />
                      Load 5 starter steps
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>

          {store.data.steps.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-3">
              {(["morning", "college", "bedtime"] as const).map((block) => {
                const meta = BLOCK_META[block];
                const Icon = meta.icon;
                const blockSteps = store.data.steps.filter((s) => s.block === block);
                const blockDone = blockSteps.filter((s) => completedSet.has(s.id)).length;
                return (
                  <Card key={block} className="flex flex-col">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="flex items-center gap-2 text-sm">
                          <Icon className="h-4 w-4 text-accent" />
                          {meta.label}
                        </CardTitle>
                        <Badge variant="subtle" className="tabular-nums">
                          {blockDone}/{blockSteps.length}
                        </Badge>
                      </div>
                      <CardDescription className="text-xs">{meta.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-2">
                      {blockSteps.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-border bg-surface/40 px-3 py-5 text-center text-xs text-muted-subtle">
                          No steps in this block yet.
                        </p>
                      ) : (
                        blockSteps.map((step) => {
                          const checked = completedSet.has(step.id);
                          return (
                            <div
                              key={step.id}
                              className={cn(
                                "flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors",
                                checked
                                  ? "border-accent/30 bg-accent-soft/45"
                                  : "border-border bg-surface"
                              )}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => toggleStep(step.id)}
                                  aria-pressed={checked}
                                  aria-label={`Toggle ${step.title}`}
                                  className={cn(
                                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer",
                                    checked
                                      ? "border-accent bg-accent text-accent-foreground"
                                      : "border-border-strong bg-card"
                                  )}
                                >
                                  {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                </button>
                                <div className="min-w-0">
                                  <p
                                    className={cn(
                                      "text-xs font-medium leading-snug",
                                      checked ? "text-foreground" : "text-muted"
                                    )}
                                  >
                                    {step.title}
                                  </p>
                                  {step.timeHint && (
                                    <p className="font-mono text-[10px] text-muted-subtle mt-0.5">
                                      {step.timeHint} IST
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 gap-0.5">
                                <button
                                  type="button"
                                  aria-label={`Edit ${step.title}`}
                                  onClick={() => {
                                    setEditingStepId(step.id);
                                    setStepBlock(step.block);
                                    setStepTitle(step.title);
                                    setStepTime(step.timeHint ?? "");
                                  }}
                                  className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${step.title}`}
                                  onClick={() => deleteStep(step.id)}
                                  className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "reviews" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-accent" />
              Weekly Review Ritual
            </CardTitle>
            <CardDescription>
              Honest weekly debrief: capture wins, spot friction, and pick one adjustment for next week.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleSaveReview}
              className="space-y-3 rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-1">
                  <Label htmlFor="rev-date">Week Ending</Label>
                  <Input
                    id="rev-date"
                    type="date"
                    max={today}
                    value={revDate}
                    onChange={(e) => setRevDate(e.target.value)}
                    className="h-9 w-40 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Week Rating (1–5)</Label>
                  <div className="flex gap-1">
                    {([1, 2, 3, 4, 5] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRevRating(r)}
                        aria-label={`Rate week ${r} of 5`}
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer",
                          revRating >= r
                            ? "border-accent/40 bg-accent-soft text-accent"
                            : "border-border bg-card text-muted-subtle"
                        )}
                      >
                        <Star className={cn("h-3.5 w-3.5", revRating >= r && "fill-current")} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <Textarea
                placeholder="Biggest win this week..."
                value={revWin}
                onChange={(e) => setRevWin(e.target.value)}
                className="min-h-[64px] text-xs"
                required
              />
              <Textarea
                placeholder="Main bottleneck or friction point..."
                value={revBottleneck}
                onChange={(e) => setRevBottleneck(e.target.value)}
                className="min-h-[64px] text-xs"
              />
              <Textarea
                placeholder="One concrete adjustment for next week..."
                value={revAdjust}
                onChange={(e) => setRevAdjust(e.target.value)}
                className="min-h-[64px] text-xs"
                required
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm">
                  {editingRevId ? "Update review" : "Save weekly review"}
                </Button>
              </div>
            </form>

            {store.data.weeklyReviews.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="h-4 w-4" />}
                title="No weekly reviews yet"
                description="Complete one quick Sunday review to keep momentum honest week after week."
              />
            ) : (
              <ul className="space-y-3">
                {store.data.weeklyReviews.map((rev) => (
                  <li
                    key={rev.id}
                    className="rounded-xl border border-border bg-surface p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="accent">Week of {formatMonthDay(rev.weekDate)}</Badge>
                        <Badge variant="subtle">{rev.rating}/5 rating</Badge>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          aria-label="Edit review"
                          onClick={() => {
                            setEditingRevId(rev.id);
                            setRevDate(rev.weekDate);
                            setRevWin(rev.biggestWin);
                            setRevBottleneck(rev.bottleneck);
                            setRevAdjust(rev.nextAdjustment);
                            setRevRating(rev.rating);
                          }}
                          className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete review"
                          onClick={() =>
                            store.update((p) => ({
                              ...p,
                              weeklyReviews: p.weeklyReviews.filter((x) => x.id !== rev.id),
                            }))
                          }
                          className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-foreground">
                      <strong className="text-accent">Win:</strong> {rev.biggestWin}
                    </p>
                    <p className="text-xs text-muted">
                      <strong className="text-foreground">Bottleneck:</strong> {rev.bottleneck}
                    </p>
                    <p className="text-xs text-muted">
                      <strong className="text-foreground">Next Adjustment:</strong> {rev.nextAdjustment}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "principles" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-accent" />
                Personal Principles & Reading Notes
              </CardTitle>
              <CardDescription>Rules, takeaways, and standards you want to revisit regularly.</CardDescription>
            </div>
            <select
              aria-label="Filter principles"
              value={prFilter}
              onChange={(e) => setPrFilter(e.target.value)}
              className="h-9 rounded-xl border border-border bg-surface px-3 text-xs text-foreground"
            >
              <option value="all">All categories</option>
              <option value="discipline">Discipline</option>
              <option value="health">Health</option>
              <option value="engineering">Engineering</option>
              <option value="mindset">Mindset</option>
            </select>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleSavePrinciple}
              className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5"
            >
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input
                  placeholder="Principle title"
                  value={prTitle}
                  onChange={(e) => setPrTitle(e.target.value)}
                  className="h-9 text-xs sm:col-span-2"
                  required
                />
                <select
                  value={prCat}
                  onChange={(e) => setPrCat(e.target.value as PersonalPrinciple["category"])}
                  className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                >
                  <option value="discipline">Discipline</option>
                  <option value="health">Health</option>
                  <option value="engineering">Engineering</option>
                  <option value="mindset">Mindset</option>
                </select>
              </div>
              <Textarea
                placeholder="Write why this matters or the lesson you learned..."
                value={prNote}
                onChange={(e) => setPrNote(e.target.value)}
                className="min-h-[72px] text-xs"
                required
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm">
                  {editingPrId ? "Update note" : "Save principle"}
                </Button>
              </div>
            </form>

            {filteredPrinciples.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-4 w-4" />}
                title="No principles saved yet"
                description="Capture personal standards and memorable reading insights here."
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredPrinciples.map((pr) => (
                  <div
                    key={pr.id}
                    className="rounded-xl border border-border bg-surface p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <Badge variant="subtle" className="capitalize">
                          {pr.category}
                        </Badge>
                        <p className="text-sm font-semibold text-foreground">{pr.title}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          aria-label="Edit principle"
                          onClick={() => {
                            setEditingPrId(pr.id);
                            setPrTitle(pr.title);
                            setPrNote(pr.note);
                            setPrCat(pr.category);
                          }}
                          className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete principle"
                          onClick={() =>
                            store.update((p) => ({
                              ...p,
                              principles: p.principles.filter((x) => x.id !== pr.id),
                            }))
                          }
                          className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-muted whitespace-pre-wrap">
                      {pr.note}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function revNextSafe(value: string): boolean {
  return value.trim().length > 0;
}
