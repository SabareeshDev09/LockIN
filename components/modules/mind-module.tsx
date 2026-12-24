"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertOctagon,
  BookOpen,
  Check,
  Flame,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Smile,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";
import { useModuleStore } from "@/hooks/use-module-store";
import { formatMonthDay, formatTimer, getTodayKey } from "@/lib/date";
import { uid } from "@/lib/services/storage-adapter";
import { createEmptyMind, sanitizeMind } from "@/lib/services/module-schemas";
import { computeHabitStreak } from "@/lib/services/progress-engine";
import { omitRecordKeys } from "@/lib/firebase/sanitize";
import type {
  DistractionLog,
  JournalEntry,
  MindHabit,
  MindState,
  MoodLog,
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

type MindTab = "habits" | "timer" | "distractions" | "journal" | "mood";

const REFLECTION_PROMPTS: ReadonlyArray<string> = [
  "What single task did I avoid today, and what was the real feeling behind it?",
  "Which moment today made me feel proud of my discipline?",
  "What distraction cost me the most focus today, and how will I block it tomorrow?",
  "If tomorrow had only one non-negotiable win, what would it be?",
  "How did my sleep and energy affect my mood and output today?",
];

const MOOD_OPTIONS: ReadonlyArray<{ mood: 1 | 2 | 3 | 4 | 5; label: MoodLog["label"] }> = [
  { mood: 1, label: "Drained" },
  { mood: 2, label: "Low" },
  { mood: 3, label: "Steady" },
  { mood: 4, label: "Focused" },
  { mood: 5, label: "Locked In" },
];

export function MindModule() {
  const store = useModuleStore<MindState>("mind", createEmptyMind, sanitizeMind);
  const today = getTodayKey();

  const [tab, setTab] = useState<MindTab>("habits");
  const [formError, setFormError] = useState<string | null>(null);

  // Habits
  const [habitDate, setHabitDate] = useState(today);
  const [hTitle, setHTitle] = useState("");
  const [hCat, setHCat] = useState<MindHabit["category"]>("focus");
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);

  // Focus timer
  const [timerLabel, setTimerLabel] = useState("Deep work session");
  const [presetMin, setPresetMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);

  // Distractions
  const [dTrigger, setDTrigger] = useState("");
  const [dCat, setDCat] = useState<DistractionLog["category"]>("phone");
  const [dMin, setDMin] = useState("15");
  const [dCounter, setDCounter] = useState("");
  const [dFilter, setDFilter] = useState("all");
  const [editingDId, setEditingDId] = useState<string | null>(null);

  // Journal
  const [jDate, setJDate] = useState(today);
  const [jTitle, setJTitle] = useState("");
  const [jPrompt, setJPrompt] = useState("");
  const [jContent, setJContent] = useState("");
  const [jSearch, setJSearch] = useState("");
  const [editingJId, setEditingJId] = useState<string | null>(null);
  const [promptIndex, setPromptIndex] = useState(0);

  // Mood
  const [mDate, setMDate] = useState(today);
  const [mValue, setMValue] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [mNote, setMNote] = useState("");

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const completedOnDate = useMemo(
    () => new Set(store.data.habitLogs[habitDate] ?? []),
    [store.data.habitLogs, habitDate]
  );

  const totalFocusMin = useMemo(
    () => store.data.focusLogs.reduce((s, f) => s + f.durationMin, 0),
    [store.data.focusLogs]
  );

  const filteredDistractions = useMemo(
    () =>
      store.data.distractions
        .filter((d) => dFilter === "all" || d.category === dFilter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [store.data.distractions, dFilter]
  );

  const filteredJournals = useMemo(() => {
    const q = jSearch.trim().toLowerCase();
    return store.data.journals
      .filter(
        (j) =>
          !q ||
          j.title.toLowerCase().includes(q) ||
          j.content.toLowerCase().includes(q)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [store.data.journals, jSearch]);

  if (store.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const handleSaveHabit = (e: FormEvent) => {
    e.preventDefault();
    if (!hTitle.trim()) {
      setFormError("Enter a habit title.");
      return;
    }
    store.update((prev) => ({
      ...prev,
      habits: editingHabitId
        ? prev.habits.map((h) => (h.id === editingHabitId ? { ...h, title: hTitle.trim(), category: hCat } : h))
        : [...prev.habits, { id: uid("mh"), title: hTitle.trim(), category: hCat, createdAt: today }],
    }));
    setHTitle("");
    setEditingHabitId(null);
    setFormError(null);
  };

  const toggleHabit = (habitId: string) => {
    store.update((prev) => {
      const current = prev.habitLogs[habitDate] ?? [];
      const next = current.includes(habitId)
        ? current.filter((id) => id !== habitId)
        : [...current, habitId];
      const nextLogs =
        next.length === 0
          ? omitRecordKeys(prev.habitLogs, [habitDate])
          : { ...prev.habitLogs, [habitDate]: next };
      return {
        ...prev,
        habitLogs: nextLogs,
      };
    });
  };

  const handleLogFocus = () => {
    const elapsedMin = Math.max(1, Math.round((presetMin * 60 - secondsLeft) / 60) || presetMin);
    setIsRunning(false);
    store.update((prev) => ({
      ...prev,
      focusLogs: [
        {
          id: uid("foc"),
          date: today,
          label: timerLabel.trim() || "Deep work session",
          durationMin: elapsedMin,
          completed: secondsLeft === 0,
          createdAt: new Date().toISOString(),
        },
        ...prev.focusLogs,
      ],
    }));
    setSecondsLeft(presetMin * 60);
  };

  const handleSaveDistraction = (e: FormEvent) => {
    e.preventDefault();
    if (!dTrigger.trim()) {
      setFormError("Describe what distracted you.");
      return;
    }
    const item: DistractionLog = {
      id: editingDId ?? uid("dist"),
      date: today,
      trigger: dTrigger.trim(),
      category: dCat,
      durationMin: Math.max(1, Math.round(Number(dMin) || 5)),
      counterAction: dCounter.trim() || undefined,
    };
    store.update((prev) => ({
      ...prev,
      distractions: editingDId
        ? prev.distractions.map((x) => (x.id === editingDId ? item : x))
        : [item, ...prev.distractions],
    }));
    setDTrigger("");
    setDCounter("");
    setDMin("15");
    setEditingDId(null);
    setFormError(null);
  };

  const handleSaveJournal = (e: FormEvent) => {
    e.preventDefault();
    if (!jContent.trim()) {
      setFormError("Write your reflection before saving.");
      return;
    }
    const item: JournalEntry = {
      id: editingJId ?? uid("jrnl"),
      date: jDate,
      title: jTitle.trim() || `Reflection · ${formatMonthDay(jDate)}`,
      prompt: jPrompt.trim() || undefined,
      content: jContent.trim(),
      updatedAt: new Date().toISOString(),
    };
    store.update((prev) => ({
      ...prev,
      journals: editingJId
        ? prev.journals.map((x) => (x.id === editingJId ? item : x))
        : [item, ...prev.journals],
    }));
    setJTitle("");
    setJPrompt("");
    setJContent("");
    setEditingJId(null);
    setFormError(null);
  };

  const handleSaveMood = (e: FormEvent) => {
    e.preventDefault();
    const meta = MOOD_OPTIONS.find((m) => m.mood === mValue)!;
    store.update((prev) => ({
      ...prev,
      moods: [
        { id: uid("mood"), date: mDate, mood: meta.mood, label: meta.label, note: mNote.trim() || undefined },
        ...prev.moods.filter((x) => x.date !== mDate),
      ].sort((a, b) => b.date.localeCompare(a.date)),
    }));
    setMNote("");
  };

  const bestStreak = store.data.habits.reduce(
    (max, h) => Math.max(max, computeHabitStreak(h.id, store.data.habitLogs, today)),
    0
  );

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon="target"
        badgeText="B · MIND"
        title="Mind & Discipline"
        description="Build mental clarity with daily habits, habit streaks, a focus timer, distraction tracking, journaling, mood logs, and reflection prompts."
        source={store.source}
        error={store.error ?? formError}
      />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-muted">Top Habit Streak</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{bestStreak} days</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">{store.data.habits.length} active habits</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Focus Logged</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{totalFocusMin} min</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">{store.data.focusLogs.length} sessions</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Journal Entries</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{store.data.journals.length}</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">Private reflections</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Distraction Time</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {store.data.distractions.reduce((s, d) => s + d.durationMin, 0)} min
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">{store.data.distractions.length} triggers caught</p>
        </Card>
      </div>

      <TabsBar<MindTab>
        ariaLabel="Mind module sections"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setFormError(null);
        }}
        tabs={[
          { id: "habits", label: "Habits & Streaks", count: store.data.habits.length },
          { id: "timer", label: "Focus Timer", count: store.data.focusLogs.length },
          { id: "distractions", label: "Distractions", count: store.data.distractions.length },
          { id: "journal", label: "Journal", count: store.data.journals.length },
          { id: "mood", label: "Mood", count: store.data.moods.length },
        ]}
      />

      {tab === "habits" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle>Daily Habit Tracker</CardTitle>
              <CardDescription>Check off habits for any date and track consecutive streaks.</CardDescription>
            </div>
            <Input type="date" max={today} value={habitDate} onChange={(e) => setHabitDate(e.target.value)} className="h-9 w-40 text-xs" aria-label="Habit log date" />
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveHabit} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-border bg-surface p-3.5 items-end">
              <Input placeholder="Habit name, e.g., No phone first 30m" value={hTitle} onChange={(e) => setHTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              <select value={hCat} onChange={(e) => setHCat(e.target.value as MindHabit["category"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                <option value="focus">Focus</option>
                <option value="sleep">Sleep</option>
                <option value="health">Health</option>
                <option value="learning">Learning</option>
                <option value="mindset">Mindset</option>
              </select>
              <Button type="submit" size="sm" className="h-9">
                <Plus className="h-3.5 w-3.5" />
                {editingHabitId ? "Update" : "Add habit"}
              </Button>
            </form>

            {store.data.habits.length === 0 ? (
              <EmptyState title="No habits yet" description="Add the core daily anchors that keep you disciplined." />
            ) : (
              <ul className="space-y-2">
                {store.data.habits.map((h) => {
                  const done = completedOnDate.has(h.id);
                  const streak = computeHabitStreak(h.id, store.data.habitLogs, today);
                  return (
                    <li key={h.id} className={cn("flex items-center justify-between gap-3 rounded-xl border p-3.5", done ? "border-accent/30 bg-accent-soft/50" : "border-border bg-surface")}>
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleHabit(h.id)}
                          aria-pressed={done}
                          aria-label={`Toggle ${h.title}`}
                          className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer", done ? "border-accent bg-accent text-accent-foreground" : "border-border-strong bg-card")}
                        >
                          {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </button>
                        <div className="min-w-0">
                          <p className={cn("truncate text-sm font-medium", done ? "text-foreground" : "text-muted")}>{h.title}</p>
                          <div className="flex items-center gap-2 text-[11px] text-muted-subtle">
                            <span className="capitalize">{h.category}</span>
                            <span className="inline-flex items-center gap-1 text-accent tabular-nums">
                              <Flame className="h-3 w-3" /> {streak}d streak
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button type="button" aria-label="Edit habit" onClick={() => { setEditingHabitId(h.id); setHTitle(h.title); setHCat(h.category); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                        <button
                          type="button"
                          aria-label="Delete habit"
                          onClick={() =>
                            store.update((p) => {
                              const cleanedLogs: Record<string, string[]> = {};
                              for (const [date, ids] of Object.entries(p.habitLogs)) {
                                const filtered = ids.filter((id) => id !== h.id);
                                if (filtered.length > 0) cleanedLogs[date] = filtered;
                              }
                              return {
                                ...p,
                                habits: p.habits.filter((x) => x.id !== h.id),
                                habitLogs: cleanedLogs,
                              };
                            })
                          }
                          className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "timer" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-accent" />
                Deep Focus Timer
              </CardTitle>
              <CardDescription>Pick a preset, eliminate tabs, and log your real focus minutes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input value={timerLabel} onChange={(e) => setTimerLabel(e.target.value)} placeholder="What are you focusing on?" className="h-9 text-xs" />
              <div className="flex flex-wrap gap-1.5">
                {[5, 15, 25, 45, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setIsRunning(false);
                      setPresetMin(m);
                      setSecondsLeft(m * 60);
                    }}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer",
                      presetMin === m ? "border-accent/40 bg-accent-soft text-accent" : "border-border bg-surface text-muted hover:text-foreground"
                    )}
                  >
                    {m} min
                  </button>
                ))}
              </div>
              <div className="rounded-2xl border border-border bg-surface py-8 text-center">
                <p className="font-mono text-5xl font-semibold tracking-tight text-foreground tabular-nums">
                  {formatTimer(secondsLeft)}
                </p>
                <p className="mt-2 text-xs text-muted-subtle">
                  {secondsLeft === 0 ? "Session complete!" : isRunning ? "Stay locked in" : "Ready"}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <Button type="button" onClick={() => setIsRunning((p) => !p)} disabled={secondsLeft === 0}>
                    {isRunning ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Start</>}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => { setIsRunning(false); setSecondsLeft(presetMin * 60); }}>
                    <RotateCcw className="h-4 w-4" /> Reset
                  </Button>
                  <Button type="button" variant="secondary" onClick={handleLogFocus}>
                    Log Session
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Focus Session History</CardTitle>
              <CardDescription>{totalFocusMin} total minutes logged.</CardDescription>
            </CardHeader>
            <CardContent>
              {store.data.focusLogs.length === 0 ? (
                <EmptyState icon={<Timer className="h-4 w-4" />} title="No sessions logged yet" description="Run the timer and hit Log Session to record your deep work history." />
              ) : (
                <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {store.data.focusLogs.map((f) => (
                    <li key={f.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{f.label}</p>
                        <p className="text-muted-subtle tabular-nums">{formatMonthDay(f.date)} · {f.durationMin} min</p>
                      </div>
                      <button type="button" aria-label="Delete session" onClick={() => store.update((p) => ({ ...p, focusLogs: p.focusLogs.filter((x) => x.id !== f.id) }))} className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "distractions" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-accent" />
                Distraction Tracker
              </CardTitle>
              <CardDescription>Spot procrastination triggers and write the counter-action.</CardDescription>
            </div>
            <select aria-label="Filter distractions" value={dFilter} onChange={(e) => setDFilter(e.target.value)} className="h-9 rounded-xl border border-border bg-surface px-3 text-xs text-foreground">
              <option value="all">All categories</option>
              <option value="phone">Phone</option>
              <option value="youtube">YouTube</option>
              <option value="social">Social Media</option>
              <option value="overthinking">Overthinking</option>
              <option value="fatigue">Fatigue</option>
              <option value="other">Other</option>
            </select>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveDistraction} className="grid gap-2.5 sm:grid-cols-2 rounded-xl border border-border bg-surface p-3.5">
              <Input placeholder="What pulled you off track?" value={dTrigger} onChange={(e) => setDTrigger(e.target.value)} className="h-9 text-xs" required />
              <Input placeholder="Counter-action next time" value={dCounter} onChange={(e) => setDCounter(e.target.value)} className="h-9 text-xs" />
              <div className="flex gap-2">
                <select value={dCat} onChange={(e) => setDCat(e.target.value as DistractionLog["category"])} className="h-9 flex-1 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                  <option value="phone">Phone</option>
                  <option value="youtube">YouTube</option>
                  <option value="social">Social Media</option>
                  <option value="overthinking">Overthinking</option>
                  <option value="fatigue">Fatigue</option>
                  <option value="other">Other</option>
                </select>
                <Input type="number" min={1} value={dMin} onChange={(e) => setDMin(e.target.value)} className="h-9 w-24 text-xs" aria-label="Minutes lost" />
              </div>
              <Button type="submit" size="sm" className="h-9 justify-self-end">{editingDId ? "Update" : "Log trigger"}</Button>
            </form>

            {filteredDistractions.length === 0 ? (
              <EmptyState icon={<AlertOctagon className="h-4 w-4" />} title="No distractions logged" description="Log triggers honestly to break repeating procrastination loops." />
            ) : (
              <ul className="space-y-2">
                {filteredDistractions.map((d) => (
                  <li key={d.id} className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">{d.trigger}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-subtle">
                        <Badge variant="warning">{d.category}</Badge>
                        <span className="tabular-nums">{d.durationMin} min</span>
                        <span>· {formatMonthDay(d.date)}</span>
                      </div>
                      {d.counterAction && <p className="text-xs text-accent">Fix: {d.counterAction}</p>}
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit distraction" onClick={() => { setEditingDId(d.id); setDTrigger(d.trigger); setDCat(d.category); setDMin(String(d.durationMin)); setDCounter(d.counterAction ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete distraction" onClick={() => store.update((p) => ({ ...p, distractions: p.distractions.filter((x) => x.id !== d.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "journal" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-accent" />
                Daily Journal & Reflection Prompts
              </CardTitle>
              <CardDescription>Private writing space to process wins, friction, and direction.</CardDescription>
            </div>
            <Input placeholder="Search entries..." value={jSearch} onChange={(e) => setJSearch(e.target.value)} className="h-9 w-full sm:w-52 text-xs" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent-soft/45 px-4 py-3 text-xs">
              <div className="flex items-start gap-2 min-w-0">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="text-foreground">{REFLECTION_PROMPTS[promptIndex]}</span>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <Button type="button" size="sm" variant="ghost" onClick={() => setPromptIndex((p) => (p + 1) % REFLECTION_PROMPTS.length)}>Next prompt</Button>
                <Button type="button" size="sm" variant="secondary" onClick={() => setJPrompt(REFLECTION_PROMPTS[promptIndex] ?? "")}>Use prompt</Button>
              </div>
            </div>

            <form onSubmit={handleSaveJournal} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input placeholder="Entry title" value={jTitle} onChange={(e) => setJTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" />
                <Input type="date" max={today} value={jDate} onChange={(e) => setJDate(e.target.value)} className="h-9 text-xs" />
              </div>
              {jPrompt && <p className="text-xs italic text-accent">Prompt: {jPrompt}</p>}
              <Textarea placeholder="Write honestly..." value={jContent} onChange={(e) => setJContent(e.target.value)} className="min-h-[110px] text-sm" required />
              <div className="flex justify-end">
                <Button type="submit" size="sm">{editingJId ? "Update entry" : "Save reflection"}</Button>
              </div>
            </form>

            {filteredJournals.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-4 w-4" />} title="No journal entries yet" description="Start with one short honest paragraph today." />
            ) : (
              <ul className="space-y-2.5">
                {filteredJournals.map((j) => (
                  <li key={j.id} className="rounded-xl border border-border bg-surface p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{j.title}</p>
                        <p className="text-[11px] text-muted-subtle">{formatMonthDay(j.date)}</p>
                      </div>
                      <div className="flex gap-1">
                        <button type="button" aria-label="Edit entry" onClick={() => { setEditingJId(j.id); setJDate(j.date); setJTitle(j.title); setJPrompt(j.prompt ?? ""); setJContent(j.content); }} className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" aria-label="Delete entry" onClick={() => store.update((p) => ({ ...p, journals: p.journals.filter((x) => x.id !== j.id) }))} className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                    {j.prompt && <p className="text-xs italic text-muted">Prompt: {j.prompt}</p>}
                    <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">{j.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "mood" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smile className="h-4 w-4 text-accent" />
              Mood Tracking
            </CardTitle>
            <CardDescription>Daily emotional baseline check-in.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveMood} className="space-y-3 rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>How are you feeling?</Label>
                <Input type="date" max={today} value={mDate} onChange={(e) => setMDate(e.target.value)} className="h-9 w-40 text-xs" />
              </div>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {MOOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.mood}
                    type="button"
                    onClick={() => setMValue(opt.mood)}
                    className={cn(
                      "min-w-0 rounded-xl border py-2.5 sm:py-3 px-0.5 sm:px-1 text-center transition-colors cursor-pointer",
                      mValue === opt.mood ? "border-accent/50 bg-accent-soft text-accent" : "border-border bg-card text-muted hover:text-foreground"
                    )}
                  >
                    <div className="text-base sm:text-lg font-semibold tabular-nums">{opt.mood}</div>
                    <div className="text-[9px] sm:text-[10px] mt-0.5 truncate">{opt.label}</div>
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input placeholder="Optional context note" value={mNote} onChange={(e) => setMNote(e.target.value)} className="h-9 text-xs" />
                <Button type="submit" size="sm" className="h-9 shrink-0">Save mood</Button>
              </div>
            </form>

            {store.data.moods.length === 0 ? (
              <EmptyState icon={<Smile className="h-4 w-4" />} title="No moods logged yet" description="Track daily energy and mood to spot patterns over time." />
            ) : (
              <ul className="space-y-2">
                {store.data.moods.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={m.mood >= 4 ? "accent" : m.mood === 3 ? "subtle" : "warning"}>{m.mood}/5 · {m.label}</Badge>
                        <span className="text-xs text-muted-subtle">{formatMonthDay(m.date)}</span>
                      </div>
                      {m.note && <p className="mt-1 text-xs text-muted">{m.note}</p>}
                    </div>
                    <button type="button" aria-label="Delete mood" onClick={() => store.update((p) => ({ ...p, moods: p.moods.filter((x) => x.id !== m.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
