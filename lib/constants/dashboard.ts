import type { LifeCategory, TaskPriority, XpEventType } from "@/types";

export const TRANSFORMATION_TOTAL_DAYS = 90;

export const XP_REWARDS: Record<XpEventType, number> = {
  task_started: 10,
  task_completed: 25,
  habit_completed: 15,
  weight_logged: 10,
  sleep_logged: 15,
  progress_updated: 15,
  focus_session: 20,
};

export const LEVEL_XP_STEP = 150;

export const CATEGORY_META: Record<
  LifeCategory,
  { label: string; shortLabel: string; dotClass: string }
> = {
  fitness: {
    label: "Fitness & Health",
    shortLabel: "Fitness",
    dotClass: "bg-[#A3FF65]",
  },
  discipline: {
    label: "Discipline & Focus",
    shortLabel: "Focus",
    dotClass: "bg-[#7CE8A8]",
  },
  academics: {
    label: "Academics",
    shortLabel: "Academics",
    dotClass: "bg-[#60A5FA]",
  },
  career: {
    label: "Career & Skills",
    shortLabel: "Career",
    dotClass: "bg-[#A78BFA]",
  },
  english: {
    label: "English & Comm",
    shortLabel: "English",
    dotClass: "bg-[#FBBF24]",
  },
  finance: {
    label: "Personal Finance",
    shortLabel: "Finance",
    dotClass: "bg-[#34D399]",
  },
  routines: {
    label: "Routines & Growth",
    shortLabel: "Routines",
    dotClass: "bg-[#93A098]",
  },
};

export const CATEGORY_OPTIONS: ReadonlyArray<LifeCategory> = [
  "discipline",
  "fitness",
  "academics",
  "career",
  "english",
  "finance",
  "routines",
];

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; badgeVariant: "destructive" | "warning" | "subtle" }
> = {
  high: { label: "High", badgeVariant: "destructive" },
  medium: { label: "Medium", badgeVariant: "warning" },
  low: { label: "Low", badgeVariant: "subtle" },
};

// Explicitly user-triggered starter templates — never pre-populated as completed data.
export const STARTER_HABIT_TEMPLATES: ReadonlyArray<{
  title: string;
  category: LifeCategory;
}> = [
  { title: "Walk for 30 minutes", category: "fitness" },
  { title: "In bed by 10:30 PM", category: "routines" },
  { title: "Study or revise 1 Sem 4 topic", category: "academics" },
  { title: "Practice 5 minutes of English speaking", category: "english" },
];

export const MICRO_STEP_SUGGESTIONS: ReadonlyArray<string> = [
  "Open the document or notebook and read just 3 lines.",
  "Put on walking shoes and step outside for 5 minutes.",
  "Write only the rough outline or first 2 bullet points.",
  "Close every distracting tab and start one clean timer.",
  "Solve just the first step of one problem on paper.",
];
