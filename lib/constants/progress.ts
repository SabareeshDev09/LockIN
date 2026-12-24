import type { ProgressEngineSettings } from "@/types/progress";

export const DEFAULT_PROGRESS_SETTINGS: ProgressEngineSettings = {
  xpRules: {
    smallTaskXp: 15,
    standardTaskXp: 25,
    majorMissionXp: 50,
    taskStartedXp: 10,
    habitCheckXp: 15,
    walkLogXp: 20,
    workoutLogXp: 30,
    sleepLogXp: 15,
    focusSessionXp: 20,
    academicCompletionXp: 30,
    projectDocXp: 100,
    speakingSessionXp: 20,
    weeklyConsistencyBonusXp: 60,
    levelXpStep: 200,
  },
  targets: {
    activeDaysPerWeek: 5,
    walkingKmPerWeek: 5,
    studyMinutesPerWeek: 300,
    sleepHoursTarget: 7.5,
    earlyBedtimeCutoff: "23:00",
    streakGraceDaysPerWeek: 1,
  },
  reminders: {
    enabled: false,
    morningPlanTime: "07:30",
    walkReminderTime: "17:30",
    bedtimeReminderTime: "22:00",
    weeklyReviewDay: "Sunday",
  },
  updatedAt: "",
};

export const RANK_TITLES: ReadonlyArray<{ minLevel: number; title: string }> = [
  { minLevel: 1, title: "Day One" },
  { minLevel: 3, title: "Consistent Builder" },
  { minLevel: 5, title: "Disciplined Operator" },
  { minLevel: 8, title: "Systems Thinker" },
  { minLevel: 12, title: "Embedded Specialist" },
  { minLevel: 16, title: "Locked In" },
];

export function getRankTitle(level: number): string {
  let current = RANK_TITLES[0]!.title;
  for (const tier of RANK_TITLES) {
    if (level >= tier.minLevel) current = tier.title;
  }
  return current;
}
