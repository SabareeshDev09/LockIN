"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Lock,
  Sparkles,
  UserRound,
  Zap,
} from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { useDashboard } from "@/hooks/use-dashboard";
import { useProgressEngine } from "@/hooks/use-progress-engine";
import { formatDateHeading } from "@/lib/date";
import { getTimeGreeting } from "@/lib/utils";
import { DateSelector } from "@/components/dashboard/date-selector";
import { TransformationProgress } from "@/components/dashboard/transformation-progress";
import { TaskPanel } from "@/components/dashboard/task-panel";
import { UpcomingTasksCard } from "@/components/dashboard/upcoming-tasks-card";
import { HabitTrackerCard } from "@/components/dashboard/habit-tracker-card";
import { WeightChartCard } from "@/components/dashboard/weight-chart-card";
import { WeeklyActivityCard } from "@/components/dashboard/weekly-activity-card";
import { SleepSummaryCard } from "@/components/dashboard/sleep-summary-card";
import { PillarProgressCards } from "@/components/dashboard/pillar-progress-cards";
import { StartNowModal } from "@/components/dashboard/start-now-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardView() {
  const { profile, isLoading: profileLoading } = useProfile();
  const dashboard = useDashboard();
  const engine = useProgressEngine();

  const unifiedXp = engine.computed?.xp ?? {
    level: dashboard.levelSummary.level,
    totalXp: dashboard.levelSummary.totalXp,
    rankTitle: "Day One",
    currentLevelXp: dashboard.levelSummary.currentLevelXp,
    nextLevelXp: dashboard.levelSummary.nextLevelXp,
    progressPercent: dashboard.levelSummary.progressPercent,
  };
  const unifiedStreak = engine.computed?.streaks.currentDailyStreak ?? dashboard.currentStreak;
  const longestStreak = engine.computed?.streaks.longestDailyStreak ?? unifiedStreak;
  const graceUsed = engine.computed?.streaks.graceDaysUsedInCurrentStreak ?? 0;

  const [greeting, setGreeting] = useState("Welcome back");
  const [startNowOpen, setStartNowOpen] = useState(false);
  const [startNowTaskId, setStartNowTaskId] = useState<string | null>(null);

  useEffect(() => {
    setGreeting(getTimeGreeting());
  }, []);

  const openStartNow = (taskId: string | null = null) => {
    setStartNowTaskId(taskId);
    setStartNowOpen(true);
  };

  if (profileLoading || dashboard.isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-40 rounded-full" />
            <Skeleton className="h-9 w-64 max-w-full sm:w-72" />
            <Skeleton className="h-4 w-52 max-w-full sm:w-56" />
          </div>
          <Skeleton className="h-11 w-full sm:w-40 rounded-xl" />
        </div>
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const completedHabitIdsForDate =
    dashboard.state.habitLogs[dashboard.selectedDate] ?? [];

  const isToday = dashboard.selectedDate === dashboard.todayKey;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Personal Greeting, Current Date & Hero START NOW Action */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">
              <Lock className="h-3 w-3" />
              Command Center
            </Badge>
            <Badge variant="subtle">
              {dashboard.source === "firestore"
                ? "Cloud synced"
                : "Local device storage"}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {greeting}, {profile.name}.
          </h1>
          <p className="text-sm text-muted">
            {formatDateHeading(dashboard.todayKey)}
          </p>
        </div>

        <div className="flex w-full items-center gap-2.5 sm:w-auto">
          <Button asChild variant="outline" size="sm" className="h-10 shrink-0">
            <Link href="/profile">
              <UserRound className="h-3.5 w-3.5" />
              Profile
            </Link>
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={() => openStartNow(null)}
            className="h-10 flex-1 sm:flex-none px-5 text-sm font-semibold tracking-wide"
          >
            <Zap className="h-4 w-4 fill-current" />
            START NOW
          </Button>
        </div>
      </section>

      {dashboard.error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{dashboard.error}</span>
        </div>
      )}

      {/* Interactive Date Selector & Previous-Day History */}
      <DateSelector
        selectedDate={dashboard.selectedDate}
        todayKey={dashboard.todayKey}
        state={dashboard.state}
        onSelectDate={dashboard.setSelectedDate}
      />

      {/* 2. 90-Day Transformation Progress */}
      <TransformationProgress
        summary={dashboard.transformation}
        todayKey={dashboard.todayKey}
        onUpdateStartDate={dashboard.setTransformationStartDate}
      />

      {/* 4, 6, 7. Key Momentum KPIs: Daily Completion %, Current Streak, Level & XP */}
      <section
        aria-label="Daily momentum metrics"
        className="grid gap-4 sm:grid-cols-3"
      >
        {/* Daily Completion */}
        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">
              {isToday ? "Daily Completion" : "Day Completion"}
            </span>
            <CheckCircle2 className="h-4 w-4 text-accent" />
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {dashboard.dailyCompletion.percent !== null
                ? `${dashboard.dailyCompletion.percent}%`
                : "—"}
            </p>
            <p className="mt-0.5 text-xs text-muted-subtle tabular-nums">
              {dashboard.dailyCompletion.totalCount > 0
                ? `${dashboard.dailyCompletion.completedCount} of ${dashboard.dailyCompletion.totalCount} (${dashboard.dailyCompletion.tasksDone}/${dashboard.dailyCompletion.tasksTotal} tasks · ${dashboard.dailyCompletion.habitsDone}/${dashboard.dailyCompletion.habitsTotal} habits)`
                : "Add a task or habit to track completion"}
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface border border-border/80">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{
                width: `${dashboard.dailyCompletion.percent ?? 0}%`,
              }}
            />
          </div>
        </Card>

        {/* Current Streak (Unified Single Source of Truth) */}
        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Current Streak</span>
            <Flame className="h-4 w-4 text-accent" />
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {unifiedStreak}{" "}
              <span className="text-sm font-normal text-muted-subtle">
                {unifiedStreak === 1 ? "day" : "days"}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted-subtle">
              {unifiedStreak > 0
                ? `Longest: ${longestStreak}d${graceUsed > 0 ? ` · ${graceUsed} grace used` : ""}`
                : "Log a task, habit, sleep, or weigh-in to begin"}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-muted-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-accent/80" />
            <span>
              {dashboard.focusSessionsForSelectedDate.length} START NOW{" "}
              {dashboard.focusSessionsForSelectedDate.length === 1
                ? "session"
                : "sessions"}{" "}
              on this date
            </span>
          </div>
        </Card>

        {/* Level & Total XP (Unified Single Source of Truth) */}
        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Total XP &amp; Level</span>
            <Sparkles className="h-4 w-4 text-accent" />
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              Level {unifiedXp.level}{" "}
              <span className="text-sm font-normal text-muted-subtle">
                · {unifiedXp.totalXp} XP
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted-subtle tabular-nums">
              {unifiedXp.rankTitle} · {unifiedXp.currentLevelXp} /{" "}
              {unifiedXp.nextLevelXp} XP to Lv {unifiedXp.level + 1}
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface border border-border/80">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{
                width: `${unifiedXp.progressPercent}%`,
              }}
            />
          </div>
        </Card>
      </section>

      {/* 3, 5. Today's Tasks & Habit Tracker */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <TaskPanel
            tasks={dashboard.selectedDayTasks}
            selectedDate={dashboard.selectedDate}
            isToday={isToday}
            onAddTask={dashboard.addTask}
            onToggleComplete={dashboard.toggleTaskComplete}
            onDeleteTask={dashboard.deleteTask}
            onStartNow={(taskId) => openStartNow(taskId)}
          />
        </div>
        <HabitTrackerCard
          habits={dashboard.state.habits}
          completedHabitIds={completedHabitIdsForDate}
          selectedDate={dashboard.selectedDate}
          onAddHabit={dashboard.addHabit}
          onAddStarterHabits={dashboard.addStarterHabits}
          onToggleHabit={(habitId) =>
            dashboard.toggleHabitForDate(habitId, dashboard.selectedDate)
          }
          onDeleteHabit={dashboard.deleteHabit}
        />
      </section>

      {/* 9, 10. Weight Progress & Weekly Activity Charts */}
      <section className="grid gap-4 lg:grid-cols-2">
        <WeightChartCard
          entries={dashboard.state.weightEntries}
          baselineWeightKg={profile.currentWeightKg}
          selectedDate={dashboard.selectedDate}
          todayKey={dashboard.todayKey}
          onLogWeight={dashboard.logWeight}
          onDeleteWeight={dashboard.deleteWeight}
        />
        <WeeklyActivityCard data={dashboard.weeklyActivity} />
      </section>

      {/* 8, 12. Upcoming Tasks & Sleep Tracking Summary */}
      <section className="grid gap-4 lg:grid-cols-2">
        <UpcomingTasksCard
          tasks={dashboard.upcomingTasks}
          targetDate={dashboard.selectedDate}
          onMoveToDate={dashboard.rescheduleTaskToDate}
          onToggleComplete={dashboard.toggleTaskComplete}
          onDeleteTask={dashboard.deleteTask}
        />
        <SleepSummaryCard
          selectedDate={dashboard.selectedDate}
          entry={dashboard.sleepForSelectedDate}
          average7d={dashboard.sleepAverage7d}
          onLogSleep={dashboard.logSleep}
          onDeleteSleep={dashboard.deleteSleepEntry}
        />
      </section>

      {/* 11. Academic & Career Progress Cards */}
      <PillarProgressCards
        items={dashboard.state.progressItems}
        onAdd={dashboard.addProgressItem}
        onAdjust={dashboard.adjustProgressItem}
        onDelete={dashboard.deleteProgressItem}
      />

      {/* 13. START NOW Anti-Procrastination Modal */}
      <StartNowModal
        open={startNowOpen}
        onOpenChange={setStartNowOpen}
        tasks={dashboard.selectedDayTasks}
        selectedDate={dashboard.selectedDate}
        initialTaskId={startNowTaskId}
        onAddTask={dashboard.addTask}
        onRecordOutcome={dashboard.recordStartNowOutcome}
      />
    </div>
  );
}
