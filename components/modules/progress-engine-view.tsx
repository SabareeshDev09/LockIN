"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { useProgressEngine } from "@/hooks/use-progress-engine";
import { APP_TIMEZONE, formatMonthDay, getKolkataTimeLabel } from "@/lib/date";
import type { ProgressEngineSettings } from "@/types/progress";
import { cn } from "@/lib/utils";
import { ModuleHeader } from "@/components/modules/module-header";
import { TabsBar } from "@/components/ui/tabs-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

type EngineTab = "overview" | "achievements" | "insights" | "settings";

const SOURCE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  body: "Body",
  mind: "Mind",
  academics: "Academics",
  career: "Career",
  english: "English",
  bonus: "Weekly Bonus",
};

export function ProgressEngineView() {
  const engine = useProgressEngine();
  const [tab, setTab] = useState<EngineTab>("overview");
  const [istTime, setIstTime] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const [draft, setDraft] = useState<ProgressEngineSettings | null>(null);

  useEffect(() => {
    setIstTime(getKolkataTimeLabel());
  }, []);

  useEffect(() => {
    if (engine.sources?.settings) {
      setDraft(engine.sources.settings);
    }
  }, [engine.sources?.settings]);

  if (engine.isLoading || !engine.computed || !engine.sources) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full max-w-72" />
        <Skeleton className="h-10 w-full" />
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const { xp, streaks, achievements, insights } = engine.computed;
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const xpChartData = Object.entries(xp.xpBySource)
    .map(([key, value]) => ({
      source: SOURCE_LABELS[key] ?? key,
      xp: value,
    }))
    .filter((d) => d.xp > 0);

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSavedNotice(false);
    const ok = await engine.updateSettings(draft);
    if (ok) setSavedNotice(true);
  };

  const handleResetConfig = async () => {
    setSavedNotice(false);
    const ok = await engine.resetSettings();
    if (ok) setSavedNotice(true);
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon="trophy"
        badgeText={`ENGINE · ${APP_TIMEZONE}`}
        title="Progress Engine"
        description={`Deduplicated XP, forgiving streaks, achievements, and rule-based weekly insights in ${APP_TIMEZONE}${istTime ? ` (${istTime} IST)` : ""}.`}
        source={engine.storageSource}
        error={engine.error}
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => void engine.refresh()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      {/* Core KPI Strip */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <span>Rank & Level</span>
            <Sparkles className="h-3.5 w-3.5 text-accent" />
          </div>
          <p className="text-xl font-semibold text-foreground tabular-nums">
            Level {xp.level}
          </p>
          <p className="text-[11px] text-accent font-medium">{xp.rankTitle}</p>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <span>Total XP</span>
            <ShieldCheck className="h-3.5 w-3.5 text-accent" />
          </div>
          <p className="text-xl font-semibold text-accent tabular-nums">
            {xp.totalXp} XP
          </p>
          <p className="text-[11px] text-muted-subtle tabular-nums">
            {xp.currentLevelXp}/{xp.nextLevelXp} to Level {xp.level + 1}
          </p>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <span>Daily Streak</span>
            <Flame className="h-3.5 w-3.5 text-accent" />
          </div>
          <p className="text-xl font-semibold text-foreground tabular-nums">
            {streaks.currentDailyStreak}{" "}
            <span className="text-xs font-normal text-muted-subtle">days</span>
          </p>
          <p className="text-[11px] text-muted-subtle tabular-nums">
            Longest: {streaks.longestDailyStreak}d
            {streaks.graceDaysUsedInCurrentStreak > 0
              ? ` · ${streaks.graceDaysUsedInCurrentStreak} grace used`
              : ""}
          </p>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <span>Weekly Streak</span>
            <Trophy className="h-3.5 w-3.5 text-accent" />
          </div>
          <p className="text-xl font-semibold text-foreground tabular-nums">
            {streaks.currentWeeklyStreak}{" "}
            <span className="text-xs font-normal text-muted-subtle">wks</span>
          </p>
          <p className="text-[11px] text-muted-subtle tabular-nums">
            This week: {streaks.activeDaysThisWeek}/{streaks.weeklyTargetDays} target days
          </p>
        </Card>
      </div>

      {/* Level progress bar */}
      <Card className="p-4 sm:p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground">
            Level {xp.level} · {xp.rankTitle}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-subtle tabular-nums">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" />
            {xp.duplicatePreventionCount} unique reward IDs · Duplicate XP blocked
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface border border-border">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${xp.progressPercent}%` }}
          />
        </div>
      </Card>

      <TabsBar<EngineTab>
        ariaLabel="Progress Engine sections"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setSavedNotice(false);
        }}
        tabs={[
          { id: "overview", label: "XP & Streaks" },
          { id: "achievements", label: "Achievements", count: unlockedCount },
          { id: "insights", label: "Weekly Insights" },
          { id: "settings", label: "Configure Rules" },
        ]}
      />

      {tab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>XP Breakdown by Pillar</CardTitle>
              <CardDescription>Computed deterministically from real stored entries across all modules.</CardDescription>
            </CardHeader>
            <CardContent>
              {xpChartData.length === 0 ? (
                <EmptyState
                  title="No XP earned yet"
                  description="Complete a task, habit, walk, focus session, or Career Quest mission to earn your first XP."
                />
              ) : (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={xpChartData} margin={{ left: -16, right: 8 }}>
                      <CartesianGrid stroke="#232A26" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="source" axisLine={false} tickLine={false} tick={{ fill: "#93A098", fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: "#66736B", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1A211D",
                          border: "1px solid #2E3832",
                          borderRadius: "12px",
                          fontSize: "12px",
                          color: "#F2F5F3",
                        }}
                        formatter={(v) => [`${v} XP`, "Awarded"]}
                      />
                      <Bar dataKey="xp" fill="#A3FF65" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent XP Ledger</CardTitle>
              <CardDescription>Every reward carries a unique ID so duplicate XP is impossible.</CardDescription>
            </CardHeader>
            <CardContent>
              {xp.recentLedger.length === 0 ? (
                <EmptyState title="Ledger is empty" description="Your verified reward history will appear here automatically." />
              ) : (
                <ul className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {xp.recentLedger.map((entry) => (
                    <li
                      key={entry.eventId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">{entry.label}</p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-subtle">
                          <Badge
                            variant={
                              entry.tier === "major"
                                ? "accent"
                                : entry.tier === "bonus"
                                ? "warning"
                                : "subtle"
                            }
                            className="px-1.5 py-0 text-[10px]"
                          >
                            {entry.tier}
                          </Badge>
                          <span>{SOURCE_LABELS[entry.source]}</span>
                          <span>· {entry.date ? formatMonthDay(entry.date) : "Undated"}</span>
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-accent tabular-nums shrink-0">
                        +{entry.xp} XP
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "achievements" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((ach) => (
            <Card
              key={ach.id}
              className={cn(
                "p-5 space-y-3",
                ach.unlocked ? "border-accent/40 bg-accent-soft/40" : "opacity-85"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl border",
                    ach.unlocked
                      ? "border-accent/40 bg-accent text-accent-foreground"
                      : "border-border bg-surface text-muted-subtle"
                  )}
                >
                  <Award className="h-4 w-4" />
                </div>
                <Badge variant={ach.unlocked ? "accent" : "subtle"}>
                  {ach.unlocked ? "Unlocked" : ach.category}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{ach.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{ach.description}</p>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-muted-subtle tabular-nums">
                  <span>
                    {ach.currentValue} / {ach.targetValue} {ach.unit}
                  </span>
                  <span>{ach.progressPercent}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${ach.progressPercent}%` }}
                  />
                </div>
              </div>
              <p className="text-[10px] text-muted-subtle">Rule: {ach.ruleExplanation}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "insights" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3">
            <div className="flex items-center gap-2 text-xs">
              <Calendar className="h-4 w-4 text-accent" />
              <span className="font-medium text-foreground">
                {formatMonthDay(insights.weekStart)} — {formatMonthDay(insights.weekEnd)}
              </span>
              <Badge variant="subtle">Rule-based · Factual only</Badge>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8"
                aria-label="Previous week"
                onClick={() => engine.shiftInsightWeek(-7)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8"
                aria-label="Next week"
                disabled={engine.insightEndDate >= engine.todayKey}
                onClick={() => engine.shiftInsightWeek(7)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs text-muted">Weekly Completion Rate</p>
              <p className="mt-1.5 text-2xl font-semibold text-accent tabular-nums">
                {insights.weeklyCompletionRate !== null ? `${insights.weeklyCompletionRate}%` : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
                {insights.weeklyCompletedCount}/{insights.weeklyTotalOpportunities} completions
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-muted">Study Time</p>
              <p className="mt-1.5 text-2xl font-semibold text-foreground tabular-nums">
                {insights.studyMinutes} <span className="text-xs font-normal text-muted-subtle">min</span>
              </p>
              <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
                Target: {insights.studyTargetMinutes} min/wk
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-muted">Fitness Progress</p>
              <p className="mt-1.5 text-2xl font-semibold text-foreground tabular-nums">
                {insights.walkingKm} <span className="text-xs font-normal text-muted-subtle">km</span>
              </p>
              <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
                {insights.workoutsCount} workouts · Target {insights.walkingTargetKm} km
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-muted">Sleep Consistency</p>
              <p className="mt-1.5 text-2xl font-semibold text-foreground tabular-nums">
                {insights.sleepAvgHours !== null ? `${insights.sleepAvgHours}h` : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
                {insights.sleepLogsCount} logs · {insights.earlyBedtimeCount} early bedtimes
              </p>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Most Consistent Habits</CardTitle>
                <CardDescription>Top checked-off habits in this 7-day IST window.</CardDescription>
              </CardHeader>
              <CardContent>
                {insights.mostConsistentHabits.length === 0 ? (
                  <EmptyState title="No completed habits in this week" description="Check off habits in Dashboard or Mind to see consistency rankings." />
                ) : (
                  <ul className="space-y-2">
                    {insights.mostConsistentHabits.map((h) => (
                      <li key={`${h.source}-${h.title}`} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 text-xs">
                        <div>
                          <p className="font-medium text-foreground">{h.title}</p>
                          <p className="text-[11px] text-muted-subtle">{h.source}</p>
                        </div>
                        <Badge variant="accent" className="tabular-nums">
                          {h.completedDays}/7 ({h.ratePercent}%)
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Frequently Skipped Habits</CardTitle>
                <CardDescription>Habits completed 3 or fewer days in this 7-day window.</CardDescription>
              </CardHeader>
              <CardContent>
                {insights.frequentlySkippedHabits.length === 0 ? (
                  <EmptyState title="No skipped habits flagged" description="Once habits are tracked for a week, low-frequency ones appear here factually." />
                ) : (
                  <ul className="space-y-2">
                    {insights.frequentlySkippedHabits.map((h) => (
                      <li key={`${h.source}-${h.title}`} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 text-xs">
                        <div>
                          <p className="font-medium text-foreground">{h.title}</p>
                          <p className="text-[11px] text-muted-subtle">{h.source}</p>
                        </div>
                        <Badge variant="warning" className="tabular-nums">
                          {h.completedDays}/7 ({h.ratePercent}%)
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-accent" />
                Transparent Rule-Based Notes
              </CardTitle>
              <CardDescription>
                Generated strictly from your stored counts and configured targets — no psychological speculation or medical claims.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {insights.factualNotes.map((note, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs text-foreground/90"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                  <span>{note}</span>
                </div>
              ))}
              <div className="pt-2 text-xs text-muted-subtle">
                Career Quest total: <strong className="text-foreground tabular-nums">{insights.careerMissionsTotal}</strong> missions completed ·{" "}
                <strong className="text-foreground tabular-nums">{insights.careerProjectsTotal}</strong> projects documented
                {insights.weightDeltaKg !== null && (
                  <>
                    {" "}· Weekly weight change:{" "}
                    <strong className="text-foreground tabular-nums">
                      {insights.weightDeltaKg > 0 ? "+" : ""}
                      {insights.weightDeltaKg} kg
                    </strong>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "settings" && draft && (
        <form onSubmit={handleSaveConfig} className="space-y-4">
          {savedNotice && (
            <div role="status" className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-xs text-accent">
              <Check className="h-4 w-4" />
              <span>Progress engine configuration saved and recalculated.</span>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>XP Rules</CardTitle>
                <CardDescription>Customize reward weights for small tasks, major missions, habits, and bonuses.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 grid-cols-2">
                {([
                  ["smallTaskXp", "Small Task XP"],
                  ["standardTaskXp", "Standard Task XP"],
                  ["majorMissionXp", "Major Mission XP"],
                  ["taskStartedXp", "START NOW Bonus"],
                  ["habitCheckXp", "Habit Check XP"],
                  ["walkLogXp", "Walk Log XP"],
                  ["workoutLogXp", "Workout Log XP"],
                  ["sleepLogXp", "Sleep Log XP"],
                  ["focusSessionXp", "Focus Session XP"],
                  ["academicCompletionXp", "Academic Item XP"],
                  ["projectDocXp", "Project Doc XP"],
                  ["speakingSessionXp", "Speaking Log XP"],
                  ["weeklyConsistencyBonusXp", "Weekly Bonus XP"],
                  ["levelXpStep", "XP per Level"],
                ] as const).map(([key, label]) => (
                  <div key={key} className="space-y-1">
                    <Label htmlFor={`xp-${key}`}>{label}</Label>
                    <Input
                      id={`xp-${key}`}
                      type="number"
                      min={key === "taskStartedXp" || key === "weeklyConsistencyBonusXp" ? 0 : 1}
                      value={draft.xpRules[key]}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                xpRules: {
                                  ...prev.xpRules,
                                  [key]: Number(e.target.value) || 0,
                                },
                              }
                            : prev
                        )
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Weekly Targets & Forgiving Streaks</CardTitle>
                  <CardDescription>Tune expectations so one tough college day never destroys your progress.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="tgt-active">Active Days / Week</Label>
                    <Input
                      id="tgt-active"
                      type="number"
                      min={1}
                      max={7}
                      value={draft.targets.activeDaysPerWeek}
                      onChange={(e) =>
                        setDraft((p) =>
                          p ? { ...p, targets: { ...p.targets, activeDaysPerWeek: Number(e.target.value) || 5 } } : p
                        )
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tgt-grace">Grace Days / Week (0–2)</Label>
                    <Input
                      id="tgt-grace"
                      type="number"
                      min={0}
                      max={2}
                      value={draft.targets.streakGraceDaysPerWeek}
                      onChange={(e) =>
                        setDraft((p) =>
                          p ? { ...p, targets: { ...p.targets, streakGraceDaysPerWeek: Number(e.target.value) || 0 } } : p
                        )
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tgt-walk">Walking km / Week</Label>
                    <Input
                      id="tgt-walk"
                      type="number"
                      min={1}
                      value={draft.targets.walkingKmPerWeek}
                      onChange={(e) =>
                        setDraft((p) =>
                          p ? { ...p, targets: { ...p.targets, walkingKmPerWeek: Number(e.target.value) || 5 } } : p
                        )
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tgt-study">Study min / Week</Label>
                    <Input
                      id="tgt-study"
                      type="number"
                      min={30}
                      value={draft.targets.studyMinutesPerWeek}
                      onChange={(e) =>
                        setDraft((p) =>
                          p ? { ...p, targets: { ...p.targets, studyMinutesPerWeek: Number(e.target.value) || 300 } } : p
                        )
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tgt-sleep">Sleep Target (hrs)</Label>
                    <Input
                      id="tgt-sleep"
                      type="number"
                      step="0.5"
                      min={4}
                      max={12}
                      value={draft.targets.sleepHoursTarget}
                      onChange={(e) =>
                        setDraft((p) =>
                          p ? { ...p, targets: { ...p.targets, sleepHoursTarget: Number(e.target.value) || 7.5 } } : p
                        )
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tgt-bed">Early Bedtime Cutoff</Label>
                    <Input
                      id="tgt-bed"
                      type="time"
                      value={draft.targets.earlyBedtimeCutoff}
                      onChange={(e) =>
                        setDraft((p) =>
                          p ? { ...p, targets: { ...p.targets, earlyBedtimeCutoff: e.target.value } } : p
                        )
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-accent" />
                    Reminder Preferences (IST)
                  </CardTitle>
                  <CardDescription>
                    Live browser/PWA notification schedules are managed in one place under Settings so reminders stay synchronized with notification permissions.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-xl border border-border bg-surface p-3.5 text-xs text-muted space-y-1.5">
                    <p>Configure your Daily Plan, Habit Check-in, Study &amp; Career Focus, and Sleep Wind-down times in <strong className="text-foreground">Asia/Kolkata (IST)</strong>.</p>
                    <p className="flex items-center gap-1.5 text-[11px] text-muted-subtle">
                      <Clock className="h-3 w-3" />
                      Explicit browser permission is always required before any notification fires.
                    </p>
                  </div>
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/settings">Open Notification &amp; Reminder Settings</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-4">
            <Button type="button" variant="ghost" size="sm" onClick={() => void handleResetConfig()} disabled={engine.saving}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Defaults
            </Button>
            <Button type="submit" size="sm" disabled={engine.saving}>
              <Save className="h-3.5 w-3.5" />
              {engine.saving ? "Saving..." : "Save Configuration"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
