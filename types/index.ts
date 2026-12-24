export type ModuleId =
  | "dashboard"
  | "fitness"
  | "discipline"
  | "academics"
  | "career"
  | "english"
  | "finance"
  | "progress"
  | "routines"
  | "profile"
  | "settings";

export type ModuleCategory = "core" | "pillars" | "system";

export type ModuleStatus = "ready" | "foundation" | "planned";

export interface ModuleConfig {
  id: ModuleId;
  label: string;
  shortLabel: string;
  href: string;
  icon: string;
  category: ModuleCategory;
  description: string;
  milestoneTag: string;
  status: ModuleStatus;
  emptyStateTitle: string;
  emptyStateDescription: string;
  plannedFeatures: ReadonlyArray<{
    title: string;
    detail: string;
  }>;
  metricsPreview: ReadonlyArray<{
    label: string;
    unit: string;
    hint: string;
  }>;
}

export interface UserProfile {
  name: string;
  age: number;
  college: string;
  degree: string;
  currentYear: string;
  currentSemester: string;
  heightCm: number;
  currentWeightKg: number;
  fitnessGoal: string;
  exercisePreference: string;
  mainChallenge: string;
  sleepPreference: string;
  overallGoal: string;
  updatedAt: string;
  onboardingCompleted: boolean;
}

export type StorageSource = "local" | "firestore";

export interface ProfileResult {
  profile: UserProfile;
  source: StorageSource;
  isDefault: boolean;
}

export interface AsyncState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
}

export interface FirebaseStatus {
  configured: boolean;
  ownerUidConfigured: boolean;
  missingKeys: ReadonlyArray<string>;
}

export type LifeCategory =
  | "fitness"
  | "discipline"
  | "academics"
  | "career"
  | "english"
  | "finance"
  | "routines";

export type TaskPriority = "high" | "medium" | "low";

export type TaskStatus = "todo" | "started" | "completed";

export interface TaskItem {
  id: string;
  title: string;
  category: LifeCategory;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD (local date)
  status: TaskStatus;
  microStep?: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
}

export interface HabitItem {
  id: string;
  title: string;
  category: LifeCategory;
  createdAt: string;
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
  createdAt: string;
}

export interface SleepEntry {
  date: string; // YYYY-MM-DD (morning wake date)
  bedtime: string; // HH:mm
  wakeTime: string; // HH:mm
  durationHours: number;
  quality: number; // 1–5
  note?: string;
  updatedAt: string;
}

export type ProgressPillar = "academics" | "career";

export interface ProgressItem {
  id: string;
  pillar: ProgressPillar;
  title: string;
  current: number;
  target: number;
  unit: string;
  note?: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  taskId: string;
  taskTitle: string;
  microStep: string;
  date: string; // YYYY-MM-DD
  durationSeconds: number;
  outcome: "started" | "completed";
  createdAt: string;
}

export type XpEventType =
  | "task_started"
  | "task_completed"
  | "habit_completed"
  | "weight_logged"
  | "sleep_logged"
  | "progress_updated"
  | "focus_session";

export interface XpEvent {
  id: string;
  date: string; // YYYY-MM-DD
  type: XpEventType;
  label: string;
  xp: number;
  createdAt: string;
}

export interface DashboardState {
  transformationStartDate: string; // YYYY-MM-DD
  tasks: TaskItem[];
  habits: HabitItem[];
  habitLogs: Record<string, string[]>; // dateKey -> habitIds completed
  weightEntries: WeightEntry[];
  sleepEntries: Record<string, SleepEntry>; // dateKey -> SleepEntry
  progressItems: ProgressItem[];
  focusSessions: FocusSession[];
  xpEvents: XpEvent[];
  updatedAt: string;
}

export interface LevelSummary {
  totalXp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export interface TransformationSummary {
  startDate: string;
  dayNumber: number;
  totalDays: number;
  daysRemaining: number;
  percent: number;
  hasStarted: boolean;
  isComplete: boolean;
}

export interface DailyCompletionSummary {
  completedCount: number;
  totalCount: number;
  percent: number | null; // null when nothing scheduled/tracked on that day
  tasksDone: number;
  tasksTotal: number;
  habitsDone: number;
  habitsTotal: number;
}

export interface WeeklyActivityPoint {
  date: string;
  label: string;
  shortDate: string;
  tasksCompleted: number;
  habitsCompleted: number;
  xpEarned: number;
  totalActions: number;
}
