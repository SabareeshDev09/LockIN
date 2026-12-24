import { DEFAULT_CAREER_MISSIONS } from "@/lib/constants/career-roadmap";
import { DEFAULT_PROGRESS_SETTINGS, getRankTitle } from "@/lib/constants/progress";
import {
  getLastNDays,
  getTodayKey,
  getWeekStartMonday,
  isValidDateKey,
  shiftDateKey,
} from "@/lib/date";
import type { DashboardState } from "@/types";
import type {
  AcademicsState,
  BodyState,
  CareerState,
  EnglishState,
  FinanceState,
  MindState,
} from "@/types/modules";
import type {
  AwardedXpEntry,
  EngineAchievement,
  EngineLevelSummary,
  EngineStreakSummary,
  HabitInsightRow,
  ProgressEngineSettings,
  WeeklyPersonalInsights,
} from "@/types/progress";

export interface AllLockInSources {
  dashboard: DashboardState;
  body: BodyState;
  mind: MindState;
  academics: AcademicsState;
  career: CareerState;
  english: EnglishState;
  finance: FinanceState;
  settings: ProgressEngineSettings;
}

export function createEmptyProgressSettings(): ProgressEngineSettings {
  return {
    xpRules: { ...DEFAULT_PROGRESS_SETTINGS.xpRules },
    targets: { ...DEFAULT_PROGRESS_SETTINGS.targets },
    reminders: { ...DEFAULT_PROGRESS_SETTINGS.reminders },
    updatedAt: "",
  };
}

export function sanitizeProgressSettings(raw: unknown): ProgressEngineSettings {
  const base = createEmptyProgressSettings();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<ProgressEngineSettings>;

  const num = (val: unknown, fallback: number, min = 0, max = 5000): number =>
    typeof val === "number" && Number.isFinite(val)
      ? Math.max(min, Math.min(max, val))
      : fallback;

  return {
    xpRules: {
      smallTaskXp: num(r.xpRules?.smallTaskXp, base.xpRules.smallTaskXp, 1, 500),
      standardTaskXp: num(r.xpRules?.standardTaskXp, base.xpRules.standardTaskXp, 1, 500),
      majorMissionXp: num(r.xpRules?.majorMissionXp, base.xpRules.majorMissionXp, 1, 1000),
      taskStartedXp: num(r.xpRules?.taskStartedXp, base.xpRules.taskStartedXp, 0, 200),
      habitCheckXp: num(r.xpRules?.habitCheckXp, base.xpRules.habitCheckXp, 1, 200),
      walkLogXp: num(r.xpRules?.walkLogXp, base.xpRules.walkLogXp, 1, 300),
      workoutLogXp: num(r.xpRules?.workoutLogXp, base.xpRules.workoutLogXp, 1, 300),
      sleepLogXp: num(r.xpRules?.sleepLogXp, base.xpRules.sleepLogXp, 1, 200),
      focusSessionXp: num(r.xpRules?.focusSessionXp, base.xpRules.focusSessionXp, 1, 300),
      academicCompletionXp: num(r.xpRules?.academicCompletionXp, base.xpRules.academicCompletionXp, 1, 500),
      projectDocXp: num(r.xpRules?.projectDocXp, base.xpRules.projectDocXp, 1, 1000),
      speakingSessionXp: num(r.xpRules?.speakingSessionXp, base.xpRules.speakingSessionXp, 1, 300),
      weeklyConsistencyBonusXp: num(r.xpRules?.weeklyConsistencyBonusXp, base.xpRules.weeklyConsistencyBonusXp, 0, 1000),
      levelXpStep: num(r.xpRules?.levelXpStep, base.xpRules.levelXpStep, 50, 2000),
    },
    targets: {
      activeDaysPerWeek: Math.round(num(r.targets?.activeDaysPerWeek, base.targets.activeDaysPerWeek, 1, 7)),
      walkingKmPerWeek: num(r.targets?.walkingKmPerWeek, base.targets.walkingKmPerWeek, 1, 200),
      studyMinutesPerWeek: num(r.targets?.studyMinutesPerWeek, base.targets.studyMinutesPerWeek, 30, 5000),
      sleepHoursTarget: num(r.targets?.sleepHoursTarget, base.targets.sleepHoursTarget, 4, 12),
      earlyBedtimeCutoff:
        typeof r.targets?.earlyBedtimeCutoff === "string" && /^\d{2}:\d{2}$/.test(r.targets.earlyBedtimeCutoff)
          ? r.targets.earlyBedtimeCutoff
          : base.targets.earlyBedtimeCutoff,
      streakGraceDaysPerWeek: Math.round(
        num(r.targets?.streakGraceDaysPerWeek, base.targets.streakGraceDaysPerWeek, 0, 2)
      ),
    },
    reminders: {
      enabled: Boolean(r.reminders?.enabled),
      morningPlanTime:
        typeof r.reminders?.morningPlanTime === "string" && /^\d{2}:\d{2}$/.test(r.reminders.morningPlanTime)
          ? r.reminders.morningPlanTime
          : base.reminders.morningPlanTime,
      walkReminderTime:
        typeof r.reminders?.walkReminderTime === "string" && /^\d{2}:\d{2}$/.test(r.reminders.walkReminderTime)
          ? r.reminders.walkReminderTime
          : base.reminders.walkReminderTime,
      bedtimeReminderTime:
        typeof r.reminders?.bedtimeReminderTime === "string" && /^\d{2}:\d{2}$/.test(r.reminders.bedtimeReminderTime)
          ? r.reminders.bedtimeReminderTime
          : base.reminders.bedtimeReminderTime,
      weeklyReviewDay:
        r.reminders?.weeklyReviewDay === "Saturday" ||
        r.reminders?.weeklyReviewDay === "Monday" ||
        r.reminders?.weeklyReviewDay === "Sunday"
          ? r.reminders.weeklyReviewDay
          : base.reminders.weeklyReviewDay,
    },
    updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : "",
  };
}

function compareTimeHHMM(a: string, b: string): number {
  const [ah = 0, am = 0] = a.split(":").map(Number);
  const [bh = 0, bm = 0] = b.split(":").map(Number);
  return ah * 60 + am - (bh * 60 + bm);
}

export function isBeforeOrAtCutoff(bedtime: string, cutoff: string): boolean {
  // Handle late-evening bedtimes (18:00–23:59) cleanly against cutoff (e.g. 23:00)
  const [bh = 0] = bedtime.split(":").map(Number);
  if (bh < 12) return false; // After midnight is not early bedtime
  return compareTimeHHMM(bedtime, cutoff) <= 0;
}

/**
 * Collects every real active date (Asia/Kolkata YYYY-MM-DD) across all modules.
 */
export function collectActiveDates(sources: AllLockInSources): Set<string> {
  const dates = new Set<string>();
  const add = (d?: string) => {
    if (d && isValidDateKey(d)) dates.add(d);
  };

  // Dashboard
  sources.dashboard.tasks.forEach((t) => {
    if (t.status === "completed") add(t.dueDate);
  });
  Object.entries(sources.dashboard.habitLogs).forEach(([d, ids]) => {
    if (ids.length > 0) add(d);
  });
  sources.dashboard.focusSessions.forEach((s) => add(s.date));
  Object.keys(sources.dashboard.sleepEntries).forEach(add);
  sources.dashboard.weightEntries.forEach((w) => add(w.date));

  // Body
  sources.body.weights.forEach((w) => add(w.date));
  sources.body.walks.forEach((w) => add(w.date));
  sources.body.workouts.forEach((w) => add(w.date));
  Object.entries(sources.body.waterLogs).forEach(([d, entry]) => {
    if (entry.liters > 0) add(d);
  });

  // Mind
  Object.entries(sources.mind.habitLogs).forEach(([d, ids]) => {
    if (ids.length > 0) add(d);
  });
  sources.mind.focusLogs.forEach((f) => add(f.date));
  sources.mind.journals.forEach((j) => add(j.date));
  sources.mind.moods.forEach((m) => add(m.date));

  // Academics (real completion dates only — never synthesize today's date)
  sources.academics.revisions.forEach((r) => {
    if (r.done) add(r.completedAt);
  });
  sources.academics.assignments.forEach((a) => {
    if (a.status === "done") add(a.dueDate);
  });

  // Career Quest (real recorded completion dates only)
  const missionDates = sources.career.completedMissionDates ?? {};
  sources.career.completedMissionIds.forEach((id) => {
    add(missionDates[id]);
  });
  sources.career.projects.forEach((p) => {
    add(p.updatedAt);
  });

  // English
  sources.english.speaking.forEach((s) => add(s.date));
  sources.english.reading.forEach((r) => add(r.date));
  sources.english.writing.forEach((w) => add(w.date));

  return dates;
}

/**
 * Builds a mathematically deduplicated XP ledger across all modules.
 * Every reward is keyed by a deterministic `eventId` in a Map so the same
 * task, habit day, walk, project, or weekly bonus can NEVER be awarded twice.
 */
export function computeDeduplicatedXpLedger(
  sources: AllLockInSources,
  activeDates?: Set<string>
): EngineLevelSummary {
  const { xpRules, targets } = sources.settings;
  const ledgerMap = new Map<string, AwardedXpEntry>();

  const award = (entry: AwardedXpEntry) => {
    if (entry.xp <= 0) return;
    if (!ledgerMap.has(entry.eventId)) {
      ledgerMap.set(entry.eventId, entry);
    }
  };

  // Dashboard tasks (small vs standard vs major mission)
  sources.dashboard.tasks.forEach((task) => {
    if (task.startedAt) {
      award({
        eventId: `dash_start_${task.id}`,
        date: task.dueDate,
        source: "dashboard",
        tier: "small",
        label: `Started: ${task.title}`,
        xp: xpRules.taskStartedXp,
      });
    }
    if (task.status === "completed") {
      const isMajor = task.priority === "high";
      const isSmall = task.priority === "low";
      award({
        eventId: `dash_task_${task.id}`,
        date: task.dueDate,
        source: "dashboard",
        tier: isMajor ? "major" : isSmall ? "small" : "standard",
        label: `${isMajor ? "Major task" : isSmall ? "Small task" : "Task"}: ${task.title}`,
        xp: isMajor
          ? xpRules.majorMissionXp
          : isSmall
          ? xpRules.smallTaskXp
          : xpRules.standardTaskXp,
      });
    }
  });

  // Dashboard habits (1 reward per habit per date max)
  const validDashHabitMap = new Map(sources.dashboard.habits.map((h) => [h.id, h.title]));
  Object.entries(sources.dashboard.habitLogs).forEach(([date, ids]) => {
    new Set(ids).forEach((habitId) => {
      const title = validDashHabitMap.get(habitId);
      if (!title) return;
      award({
        eventId: `dash_habit_${habitId}_${date}`,
        date,
        source: "dashboard",
        tier: "small",
        label: `Habit: ${title}`,
        xp: xpRules.habitCheckXp,
      });
    });
  });

  // Dashboard sleep logs (1 reward per date)
  Object.values(sources.dashboard.sleepEntries).forEach((entry) => {
    award({
      eventId: `dash_sleep_${entry.date}`,
      date: entry.date,
      source: "body",
      tier: "small",
      label: `Sleep logged (${entry.durationHours}h)`,
      xp: xpRules.sleepLogXp,
    });
  });

  // Body walks & workouts
  sources.body.walks.forEach((walk) => {
    award({
      eventId: `body_walk_${walk.id}`,
      date: walk.date,
      source: "body",
      tier: walk.distanceKm >= 5 ? "major" : "standard",
      label: `Walk: ${walk.distanceKm} km (${walk.durationMin}m)`,
      xp: walk.distanceKm >= 5 ? xpRules.majorMissionXp : xpRules.walkLogXp,
    });
  });
  sources.body.workouts.forEach((wo) => {
    award({
      eventId: `body_workout_${wo.id}`,
      date: wo.date,
      source: "body",
      tier: wo.intensity === "hard" ? "major" : "standard",
      label: `Workout: ${wo.title}`,
      xp: wo.intensity === "hard" ? xpRules.majorMissionXp : xpRules.workoutLogXp,
    });
  });

  // Mind habits & focus sessions
  const validMindHabitMap = new Map(sources.mind.habits.map((h) => [h.id, h.title]));
  Object.entries(sources.mind.habitLogs).forEach(([date, ids]) => {
    new Set(ids).forEach((habitId) => {
      const title = validMindHabitMap.get(habitId);
      if (!title) return;
      award({
        eventId: `mind_habit_${habitId}_${date}`,
        date,
        source: "mind",
        tier: "small",
        label: `Mind habit: ${title}`,
        xp: xpRules.habitCheckXp,
      });
    });
  });
  sources.mind.focusLogs.forEach((f) => {
    award({
      eventId: `mind_focus_${f.id}`,
      date: f.date,
      source: "mind",
      tier: f.durationMin >= 45 ? "major" : "standard",
      label: `Focus: ${f.label} (${f.durationMin}m)`,
      xp: f.durationMin >= 45 ? xpRules.majorMissionXp : xpRules.focusSessionXp,
    });
  });

  // Academics assignments & revisions
  sources.academics.assignments.forEach((a) => {
    if (a.status === "done") {
      award({
        eventId: `acad_asg_${a.id}`,
        date: a.dueDate,
        source: "academics",
        tier: "standard",
        label: `Assignment: ${a.title}`,
        xp: xpRules.academicCompletionXp,
      });
    }
  });
  sources.academics.revisions.forEach((r) => {
    if (r.done) {
      // Preserve actual completion date; never regenerate with today's date.
      const realDate =
        r.completedAt && isValidDateKey(r.completedAt)
          ? r.completedAt
          : r.targetDate && isValidDateKey(r.targetDate)
          ? r.targetDate
          : "";
      award({
        eventId: `acad_rev_${r.id}`,
        date: realDate,
        source: "academics",
        tier: "small",
        label: `Revision: ${r.topic}`,
        xp: xpRules.smallTaskXp,
      });
    }
  });

  // Career Quest missions & documented projects
  const allCareerMissions = [
    ...DEFAULT_CAREER_MISSIONS,
    ...sources.career.customMissions,
  ];
  const missionLookup = new Map(allCareerMissions.map((m) => [m.id, m]));
  const completedMissionDates = sources.career.completedMissionDates ?? {};
  new Set(sources.career.completedMissionIds).forEach((id) => {
    const mission = missionLookup.get(id);
    if (!mission) return;
    const isMajor = mission.difficulty === "Advanced" || mission.xp >= 90;
    const recordedDate = completedMissionDates[mission.id];
    const realDate =
      recordedDate && isValidDateKey(recordedDate) ? recordedDate : "";
    award({
      eventId: `career_mission_${mission.id}`,
      date: realDate,
      source: "career",
      tier: isMajor ? "major" : "standard",
      label: `Quest: ${mission.title}`,
      xp: isMajor ? Math.max(mission.xp, xpRules.majorMissionXp) : mission.xp,
    });
  });
  sources.career.projects.forEach((p) => {
    award({
      eventId: `career_proj_${p.id}`,
      date: p.updatedAt && isValidDateKey(p.updatedAt) ? p.updatedAt : "",
      source: "career",
      tier: "major",
      label: `Project: ${p.title}`,
      xp: xpRules.projectDocXp,
    });
  });

  // English speaking
  sources.english.speaking.forEach((s) => {
    award({
      eventId: `eng_spk_${s.id}`,
      date: s.date,
      source: "english",
      tier: s.isWeeklyChallenge ? "major" : "standard",
      label: `${s.isWeeklyChallenge ? "Weekly Challenge" : "Speaking"}: ${s.topic}`,
      xp: s.isWeeklyChallenge ? xpRules.majorMissionXp : xpRules.speakingSessionXp,
    });
  });

  // Weekly consistency bonus (1 reward per ISO week max!)
  const dates = activeDates ?? collectActiveDates(sources);
  const weekCounts = new Map<string, number>();
  dates.forEach((dateKey) => {
    const wk = getWeekStartMonday(dateKey);
    weekCounts.set(wk, (weekCounts.get(wk) ?? 0) + 1);
  });
  weekCounts.forEach((count, weekMonday) => {
    if (count >= targets.activeDaysPerWeek) {
      award({
        eventId: `bonus_week_${weekMonday}`,
        date: weekMonday,
        source: "bonus",
        tier: "bonus",
        label: `Weekly Consistency Bonus (${count}/7 days)`,
        xp: xpRules.weeklyConsistencyBonusXp,
      });
    }
  });

  const ledger = Array.from(ledgerMap.values()).sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    return b.date.localeCompare(a.date);
  });
  const xpBySource: EngineLevelSummary["xpBySource"] = {
    dashboard: 0,
    body: 0,
    mind: 0,
    academics: 0,
    career: 0,
    english: 0,
    bonus: 0,
  };
  let totalXp = 0;
  for (const item of ledger) {
    totalXp += item.xp;
    xpBySource[item.source] += item.xp;
  }

  const step = Math.max(50, xpRules.levelXpStep);
  const level = Math.floor(totalXp / step) + 1;
  const currentLevelXp = totalXp % step;

  return {
    totalXp,
    level,
    rankTitle: getRankTitle(level),
    currentLevelXp,
    nextLevelXp: step,
    progressPercent: Math.round((currentLevelXp / step) * 100),
    xpBySource,
    recentLedger: ledger.slice(0, 25),
    duplicatePreventionCount: ledger.length,
  };
}

export function computeHabitStreak(
  habitId: string,
  logs: Record<string, string[]>,
  todayKey: string = getTodayKey()
): number {
  let cursor = todayKey;
  if (!(logs[cursor] ?? []).includes(habitId)) {
    cursor = shiftDateKey(todayKey, -1);
    if (!(logs[cursor] ?? []).includes(habitId)) return 0;
  }
  let streak = 0;
  while (streak < 3650 && (logs[cursor] ?? []).includes(habitId)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

/**
 * Forgiving daily + weekly streak calculator in Asia/Kolkata timezone.
 * Supports `streakGraceDaysPerWeek` (default 1) so an occasional missed day
 * does not brutally erase weeks of progress.
 */
export function computeForgivingStreaks(
  activeDates: Set<string>,
  weeklyTargetDays: number,
  graceDaysPerWeek: number,
  todayKey: string = getTodayKey()
): EngineStreakSummary {
  const todayIsActive = activeDates.has(todayKey);

  // Current daily streak walking backwards from today (or yesterday if today not yet logged)
  let currentDailyStreak = 0;
  let graceDaysUsedInCurrentStreak = 0;
  let cursor = todayIsActive ? todayKey : shiftDateKey(todayKey, -1);

  if (todayIsActive || activeDates.has(cursor)) {
    const gracePerWeek = new Map<string, number>();
    let consecutiveMissed = 0;

    for (let i = 0; i < 3650; i += 1) {
      if (activeDates.has(cursor)) {
        currentDailyStreak += 1;
        consecutiveMissed = 0;
      } else {
        const wk = getWeekStartMonday(cursor);
        const used = gracePerWeek.get(wk) ?? 0;
        if (used < graceDaysPerWeek && consecutiveMissed === 0) {
          // Consume 1 grace day only when the day immediately before it is active
          const prevDay = shiftDateKey(cursor, -1);
          if (activeDates.has(prevDay)) {
            gracePerWeek.set(wk, used + 1);
            graceDaysUsedInCurrentStreak += 1;
            consecutiveMissed += 1;
          } else {
            break;
          }
        } else {
          break;
        }
      }
      cursor = shiftDateKey(cursor, -1);
    }
  }

  // Longest daily streak across entire history (strict active-day run)
  const sortedDates = Array.from(activeDates).sort();
  let longestDailyStreak = 0;
  let run = 0;
  for (let i = 0; i < sortedDates.length; i += 1) {
    if (i === 0) {
      run = 1;
    } else {
      const expectedNext = shiftDateKey(sortedDates[i - 1]!, 1);
      run = sortedDates[i] === expectedNext ? run + 1 : 1;
    }
    if (run > longestDailyStreak) longestDailyStreak = run;
  }
  // Ensure longest streak never displays lower than current forgiving streak
  longestDailyStreak = Math.max(longestDailyStreak, currentDailyStreak);

  // Weekly consistency streak
  const weekCounts = new Map<string, number>();
  sortedDates.forEach((d) => {
    const wk = getWeekStartMonday(d);
    weekCounts.set(wk, (weekCounts.get(wk) ?? 0) + 1);
  });

  const currentWeekStart = getWeekStartMonday(todayKey);
  const activeDaysThisWeek = weekCounts.get(currentWeekStart) ?? 0;

  let currentWeeklyStreak = 0;
  let wkCursor =
    activeDaysThisWeek >= weeklyTargetDays
      ? currentWeekStart
      : shiftDateKey(currentWeekStart, -7);

  while ((weekCounts.get(wkCursor) ?? 0) >= weeklyTargetDays) {
    currentWeeklyStreak += 1;
    wkCursor = shiftDateKey(wkCursor, -7);
  }

  const consistentWeeks = Array.from(weekCounts.entries())
    .filter(([, count]) => count >= weeklyTargetDays)
    .map(([wk]) => wk)
    .sort();

  let longestWeeklyStreak = 0;
  let wkRun = 0;
  for (let i = 0; i < consistentWeeks.length; i += 1) {
    if (i === 0) {
      wkRun = 1;
    } else {
      wkRun = shiftDateKey(consistentWeeks[i - 1]!, 7) === consistentWeeks[i] ? wkRun + 1 : 1;
    }
    if (wkRun > longestWeeklyStreak) longestWeeklyStreak = wkRun;
  }

  return {
    currentDailyStreak,
    longestDailyStreak,
    graceDaysUsedInCurrentStreak,
    currentWeeklyStreak,
    longestWeeklyStreak,
    activeDaysThisWeek,
    totalActiveDays: activeDates.size,
    weeklyTargetDays,
    todayIsActive,
  };
}

function getBestRolling7DayWalkKm(walks: BodyState["walks"]): number {
  if (walks.length === 0) return 0;
  const byDate = new Map<string, number>();
  walks.forEach((w) => byDate.set(w.date, (byDate.get(w.date) ?? 0) + w.distanceKm));
  let best = 0;
  byDate.forEach((_, anchorDate) => {
    const windowDays = getLastNDays(anchorDate, 7);
    const sum = windowDays.reduce((acc, d) => acc + (byDate.get(d) ?? 0), 0);
    if (sum > best) best = sum;
  });
  return Number(best.toFixed(1));
}

export function computeAchievements(
  sources: AllLockInSources,
  activeDates: Set<string>,
  streaks: EngineStreakSummary
): EngineAchievement[] {
  const bestWalkWeekKm = getBestRolling7DayWalkKm(sources.body.walks);
  const cProjectsCount = sources.career.projects.length;
  const academicDoneCount =
    sources.academics.assignments.filter((a) => a.status === "done").length +
    sources.academics.revisions.filter((r) => r.done).length +
    sources.academics.subjects.filter((s) => Boolean(s.grade)).length;
  const focusMinutes =
    sources.mind.focusLogs.reduce((s, f) => s + f.durationMin, 0) +
    Math.round(
      sources.dashboard.focusSessions.reduce((s, f) => s + f.durationSeconds, 0) / 60
    );
  const speakingCount = sources.english.speaking.length;
  const financeReady =
    sources.finance.transactions.length > 0 && sources.finance.budgets.length > 0;

  const make = (
    id: string,
    title: string,
    description: string,
    category: EngineAchievement["category"],
    currentValue: number,
    targetValue: number,
    unit: string,
    ruleExplanation: string
  ): EngineAchievement => ({
    id,
    title,
    description,
    category,
    unlocked: currentValue >= targetValue,
    currentValue: Math.min(currentValue, targetValue),
    targetValue,
    unit,
    progressPercent: Math.min(100, Math.round((currentValue / Math.max(1, targetValue)) * 100)),
    ruleExplanation,
  });

  return [
    make(
      "first_day",
      "First Day Completed",
      "Log your first real completion in LOCK IN.",
      "Consistency",
      activeDates.size,
      1,
      "day",
      "Active days >= 1 across any module."
    ),
    make(
      "seven_day",
      "Seven-Day Consistency",
      "Build a 7-day active streak (or longest streak).",
      "Consistency",
      Math.max(streaks.currentDailyStreak, streaks.longestDailyStreak),
      7,
      "days",
      "Current or longest daily streak >= 7."
    ),
    make(
      "first_5km_week",
      "First 5 KM Walking Week",
      "Walk 5 km or more within any 7-day rolling window.",
      "Body",
      bestWalkWeekKm,
      5,
      "km",
      "Sum of Body walk logs in any 7 days >= 5 km."
    ),
    make(
      "first_c_project",
      "First C / Embedded Project",
      "Document your first hardware or simulation project in Career Quest.",
      "Career",
      cProjectsCount,
      1,
      "project",
      "Career Quest documented projects >= 1."
    ),
    make(
      "first_academic",
      "First Academic Milestone",
      "Complete an assignment, revision topic, or graded subject.",
      "Academics",
      academicDoneCount,
      1,
      "item",
      "Completed assignments + revisions + graded subjects >= 1."
    ),
    make(
      "focus_hour",
      "Deep Focus Hour",
      "Accumulate 60 minutes of focused work or START NOW timers.",
      "Mind",
      focusMinutes,
      60,
      "min",
      "Mind focus logs + Dashboard START NOW time >= 60 min."
    ),
    make(
      "english_voice",
      "Voice of Clarity",
      "Complete 3 speaking practice sessions in English Lab.",
      "English",
      speakingCount,
      3,
      "sessions",
      "English Lab speaking logs >= 3."
    ),
    make(
      "finance_discipline",
      "Budget Discipline",
      "Log real transactions and set at least one monthly budget.",
      "Finance",
      financeReady ? 1 : 0,
      1,
      "setup",
      "At least 1 transaction AND 1 monthly budget in Finance."
    ),
    make(
      "thirty_days",
      "Thirty Days of Progress",
      "Reach 30 total unique active days recorded in Asia/Kolkata.",
      "Consistency",
      activeDates.size,
      30,
      "days",
      "Total unique active dates >= 30."
    ),
  ];
}

/**
 * Generates transparent, strictly factual weekly insights based ONLY on
 * real stored records inside the 7-day window ending on `weekEndDate`.
 */
export function computeWeeklyInsights(
  sources: AllLockInSources,
  weekEndDate: string = getTodayKey()
): WeeklyPersonalInsights {
  const days = getLastNDays(weekEndDate, 7);
  const daySet = new Set(days);
  const { targets } = sources.settings;

  // Habit consistency across Dashboard + Mind
  const habitRows: HabitInsightRow[] = [];
  sources.dashboard.habits.forEach((h) => {
    const completedDays = days.filter((d) =>
      (sources.dashboard.habitLogs[d] ?? []).includes(h.id)
    ).length;
    habitRows.push({
      title: h.title,
      source: "Dashboard",
      completedDays,
      totalDays: 7,
      ratePercent: Math.round((completedDays / 7) * 100),
    });
  });
  sources.mind.habits.forEach((h) => {
    const completedDays = days.filter((d) =>
      (sources.mind.habitLogs[d] ?? []).includes(h.id)
    ).length;
    habitRows.push({
      title: h.title,
      source: "Mind",
      completedDays,
      totalDays: 7,
      ratePercent: Math.round((completedDays / 7) * 100),
    });
  });

  const sortedHabits = [...habitRows].sort((a, b) => b.completedDays - a.completedDays);
  const mostConsistentHabits = sortedHabits.filter((h) => h.completedDays > 0).slice(0, 3);
  const frequentlySkippedHabits = [...habitRows]
    .filter((h) => h.completedDays <= 3)
    .sort((a, b) => a.completedDays - b.completedDays)
    .slice(0, 3);

  // Study time (Mind focus + Dashboard START NOW + English reading)
  const focusMin =
    sources.mind.focusLogs
      .filter((f) => daySet.has(f.date))
      .reduce((s, f) => s + f.durationMin, 0) +
    Math.round(
      sources.dashboard.focusSessions
        .filter((s) => daySet.has(s.date))
        .reduce((acc, s) => acc + s.durationSeconds, 0) / 60
    );
  const readingMin = sources.english.reading
    .filter((r) => daySet.has(r.date))
    .reduce((s, r) => s + r.minutes, 0);
  const studyMinutes = focusMin + readingMin;

  // Fitness progress
  const weekWalks = sources.body.walks.filter((w) => daySet.has(w.date));
  const walkingKm = Number(weekWalks.reduce((s, w) => s + w.distanceKm, 0).toFixed(1));
  const walkingMinutes = weekWalks.reduce((s, w) => s + w.durationMin, 0);
  const workoutsCount = sources.body.workouts.filter((w) => daySet.has(w.date)).length;

  const sortedWeights = [...sources.body.weights].sort((a, b) => a.date.localeCompare(b.date));
  const weekWeights = sortedWeights.filter((w) => daySet.has(w.date));
  const weightDeltaKg =
    weekWeights.length >= 2
      ? Number(
          (
            weekWeights[weekWeights.length - 1]!.weightKg - weekWeights[0]!.weightKg
          ).toFixed(1)
        )
      : null;

  // Sleep consistency
  const sleepLogs = days
    .map((d) => sources.dashboard.sleepEntries[d])
    .filter((e): e is NonNullable<typeof e> => Boolean(e));
  const sleepLogsCount = sleepLogs.length;
  const sleepAvgHours =
    sleepLogsCount > 0
      ? Number(
          (sleepLogs.reduce((s, e) => s + e.durationHours, 0) / sleepLogsCount).toFixed(1)
        )
      : null;
  const earlyBedtimeCount = sleepLogs.filter((e) =>
    isBeforeOrAtCutoff(e.bedtime, targets.earlyBedtimeCutoff)
  ).length;

  // Weekly completion rate (Dashboard tasks scheduled in week + Dashboard/Mind habit slots)
  const weekTasks = sources.dashboard.tasks.filter((t) => daySet.has(t.dueDate));
  const weekTasksDone = weekTasks.filter((t) => t.status === "completed").length;
  const habitOpportunities = habitRows.length * 7;
  const habitDoneTotal = habitRows.reduce((s, h) => s + h.completedDays, 0);
  const weeklyCompletedCount = weekTasksDone + habitDoneTotal;
  const weeklyTotalOpportunities = weekTasks.length + habitOpportunities;
  const weeklyCompletionRate =
    weeklyTotalOpportunities > 0
      ? Math.round((weeklyCompletedCount / weeklyTotalOpportunities) * 100)
      : null;

  const allActive = collectActiveDates(sources);
  const activeDaysInWeek = days.filter((d) => allActive.has(d)).length;

  // Strictly rule-based, factual summary statements
  const factualNotes: string[] = [];
  if (activeDaysInWeek === 0) {
    factualNotes.push("No activities were recorded during this 7-day window.");
  } else {
    factualNotes.push(
      `Rule: Active days (${activeDaysInWeek}/7) ${
        activeDaysInWeek >= targets.activeDaysPerWeek ? "met" : "is below"
      } your configured target of ${targets.activeDaysPerWeek} days/week.`
    );
  }
  if (walkingKm > 0 || sources.body.walks.length > 0) {
    factualNotes.push(
      `Rule: Walking distance (${walkingKm} km) is ${
        walkingKm >= targets.walkingKmPerWeek ? "at or above" : `${(targets.walkingKmPerWeek - walkingKm).toFixed(1)} km short of`
      } your ${targets.walkingKmPerWeek} km/week target.`
    );
  }
  if (studyMinutes > 0) {
    factualNotes.push(
      `Rule: Logged study time (${studyMinutes} min = ${focusMin}m focus + ${readingMin}m reading) vs ${targets.studyMinutesPerWeek} min/week target.`
    );
  }
  if (sleepAvgHours !== null) {
    factualNotes.push(
      `Rule: Average logged sleep (${sleepAvgHours} hrs across ${sleepLogsCount} logs) compared against your ${targets.sleepHoursTarget} hrs preference.`
    );
  }
  if (frequentlySkippedHabits.length > 0) {
    const worst = frequentlySkippedHabits[0]!;
    factualNotes.push(
      `Rule: "${worst.title}" was checked off ${worst.completedDays}/7 days this week — consider reducing its friction or starting with a 5-minute version.`
    );
  }

  return {
    weekStart: days[0]!,
    weekEnd: days[days.length - 1]!,
    mostConsistentHabits,
    frequentlySkippedHabits,
    studyMinutes,
    studyTargetMinutes: targets.studyMinutesPerWeek,
    walkingKm,
    walkingMinutes,
    walkingTargetKm: targets.walkingKmPerWeek,
    workoutsCount,
    weightDeltaKg,
    sleepLogsCount,
    sleepAvgHours,
    earlyBedtimeCount,
    careerMissionsTotal: sources.career.completedMissionIds.length,
    careerProjectsTotal: sources.career.projects.length,
    weeklyCompletionRate,
    weeklyCompletedCount,
    weeklyTotalOpportunities,
    activeDaysInWeek,
    factualNotes,
  };
}
