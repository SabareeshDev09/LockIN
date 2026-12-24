export interface XpRulesConfig {
  smallTaskXp: number;
  standardTaskXp: number;
  majorMissionXp: number;
  taskStartedXp: number;
  habitCheckXp: number;
  walkLogXp: number;
  workoutLogXp: number;
  sleepLogXp: number;
  focusSessionXp: number;
  academicCompletionXp: number;
  projectDocXp: number;
  speakingSessionXp: number;
  weeklyConsistencyBonusXp: number;
  levelXpStep: number;
}

export interface WeeklyTargetsConfig {
  activeDaysPerWeek: number; // e.g., 5 of 7 days counts as a consistent week
  walkingKmPerWeek: number;
  studyMinutesPerWeek: number;
  sleepHoursTarget: number;
  earlyBedtimeCutoff: string; // HH:mm
  streakGraceDaysPerWeek: number; // forgiving missed-day buffer (0–2)
}

export interface ReminderPreferences {
  enabled: boolean;
  morningPlanTime: string;
  walkReminderTime: string;
  bedtimeReminderTime: string;
  weeklyReviewDay: "Sunday" | "Monday" | "Saturday";
}

export interface ProgressEngineSettings {
  xpRules: XpRulesConfig;
  targets: WeeklyTargetsConfig;
  reminders: ReminderPreferences;
  updatedAt: string;
}

export interface AwardedXpEntry {
  eventId: string; // Deterministic unique ID to prevent duplicate XP rewards
  date: string; // YYYY-MM-DD (Asia/Kolkata)
  source: "dashboard" | "body" | "mind" | "academics" | "career" | "english" | "bonus";
  tier: "small" | "standard" | "major" | "bonus";
  label: string;
  xp: number;
}

export interface EngineLevelSummary {
  totalXp: number;
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  xpBySource: Record<AwardedXpEntry["source"], number>;
  recentLedger: AwardedXpEntry[];
  duplicatePreventionCount: number;
}

export interface EngineStreakSummary {
  currentDailyStreak: number;
  longestDailyStreak: number;
  graceDaysUsedInCurrentStreak: number;
  currentWeeklyStreak: number;
  longestWeeklyStreak: number;
  activeDaysThisWeek: number;
  totalActiveDays: number;
  weeklyTargetDays: number;
  todayIsActive: boolean;
}

export interface EngineAchievement {
  id: string;
  title: string;
  description: string;
  category: "Consistency" | "Body" | "Mind" | "Academics" | "Career" | "English" | "Finance";
  unlocked: boolean;
  currentValue: number;
  targetValue: number;
  unit: string;
  progressPercent: number;
  ruleExplanation: string;
}

export interface HabitInsightRow {
  title: string;
  source: "Dashboard" | "Mind";
  completedDays: number;
  totalDays: number;
  ratePercent: number;
}

export interface WeeklyPersonalInsights {
  weekStart: string;
  weekEnd: string;
  mostConsistentHabits: HabitInsightRow[];
  frequentlySkippedHabits: HabitInsightRow[];
  studyMinutes: number;
  studyTargetMinutes: number;
  walkingKm: number;
  walkingMinutes: number;
  walkingTargetKm: number;
  workoutsCount: number;
  weightDeltaKg: number | null;
  sleepLogsCount: number;
  sleepAvgHours: number | null;
  earlyBedtimeCount: number;
  careerMissionsTotal: number;
  careerProjectsTotal: number;
  weeklyCompletionRate: number | null;
  weeklyCompletedCount: number;
  weeklyTotalOpportunities: number;
  activeDaysInWeek: number;
  factualNotes: string[];
}
