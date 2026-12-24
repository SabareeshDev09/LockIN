import { doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { LEVEL_XP_STEP, TRANSFORMATION_TOTAL_DAYS } from "@/lib/constants/dashboard";
import {
  diffDays,
  formatMonthDay,
  formatWeekdayShort,
  getLastNDays,
  getTodayKey,
  isValidDateKey,
  shiftDateKey,
} from "@/lib/date";
import { getFirebaseAuth, isAuthorizedOwner } from "@/lib/firebase/auth";
import { getFirestoreDb } from "@/lib/firebase/firestore";
import { formatFirebaseError } from "@/lib/firebase/errors";
import { stripUndefinedDeep } from "@/lib/firebase/sanitize";
import {
  enqueueSync,
  hasPendingSync,
  isDeviceOnline,
  removeFromQueue,
} from "@/lib/services/sync-queue";
import type {
  DailyCompletionSummary,
  DashboardState,
  LevelSummary,
  StorageSource,
  TransformationSummary,
  WeeklyActivityPoint,
} from "@/types";

const LOCAL_DASHBOARD_STORAGE_KEY = "lock-in:dashboard:v1";
const DASHBOARD_OP_KEY = "dashboard:state";

export function createEmptyDashboardState(startDate?: string): DashboardState {
  const safeStart = startDate && isValidDateKey(startDate) ? startDate : getTodayKey();
  return {
    transformationStartDate: safeStart,
    tasks: [],
    habits: [],
    habitLogs: {},
    weightEntries: [],
    sleepEntries: {},
    progressItems: [],
    focusSessions: [],
    xpEvents: [],
    updatedAt: "",
  };
}

function sanitizeDashboardState(input: Partial<DashboardState> | null | undefined): DashboardState {
  const empty = createEmptyDashboardState();
  if (!input || typeof input !== "object") return empty;

  return {
    transformationStartDate:
      typeof input.transformationStartDate === "string" &&
      isValidDateKey(input.transformationStartDate)
        ? input.transformationStartDate
        : empty.transformationStartDate,
    tasks: Array.isArray(input.tasks) ? input.tasks : [],
    habits: Array.isArray(input.habits) ? input.habits : [],
    habitLogs:
      input.habitLogs && typeof input.habitLogs === "object" ? input.habitLogs : {},
    weightEntries: Array.isArray(input.weightEntries) ? input.weightEntries : [],
    sleepEntries:
      input.sleepEntries && typeof input.sleepEntries === "object"
        ? input.sleepEntries
        : {},
    progressItems: Array.isArray(input.progressItems) ? input.progressItems : [],
    focusSessions: Array.isArray(input.focusSessions) ? input.focusSessions : [],
    xpEvents: Array.isArray(input.xpEvents) ? input.xpEvents : [],
    updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : "",
  };
}

export interface DashboardLoadResult {
  state: DashboardState;
  source: StorageSource;
}

function readLocalDashboard(): DashboardLoadResult {
  if (typeof window === "undefined") {
    return { state: createEmptyDashboardState(), source: "local" };
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_DASHBOARD_STORAGE_KEY);
    if (!raw) {
      return { state: createEmptyDashboardState(), source: "local" };
    }
    const parsed = JSON.parse(raw) as Partial<DashboardState>;
    return {
      state: sanitizeDashboardState(parsed),
      source: "local",
    };
  } catch {
    return { state: createEmptyDashboardState(), source: "local" };
  }
}

function writeLocalDashboard(state: DashboardState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_DASHBOARD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota errors so Firestore sync still proceeds
  }
}

export async function loadDashboardState(): Promise<DashboardLoadResult> {
  if (hasPendingSync(DASHBOARD_OP_KEY)) {
    return readLocalDashboard();
  }

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;

  if (db && isAuthorizedOwner(currentUser) && currentUser) {
    const ref = doc(db, "users", currentUser.uid, "dashboard", "state");
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const state = sanitizeDashboardState(snap.data() as Partial<DashboardState>);
      writeLocalDashboard(state);
      return { state, source: "firestore" };
    }
    return { state: createEmptyDashboardState(), source: "firestore" };
  }

  return readLocalDashboard();
}

export async function persistDashboardState(state: DashboardState): Promise<StorageSource> {
  const next = stripUndefinedDeep<DashboardState>({
    ...state,
    updatedAt: new Date().toISOString(),
  });

  writeLocalDashboard(next);

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;

  if (db && isAuthorizedOwner(currentUser) && currentUser) {
    if (!isDeviceOnline()) {
      enqueueSync({
        opKey: DASHBOARD_OP_KEY,
        kind: "dashboard",
        payload: next as unknown as Record<string, unknown>,
      });
      return "local";
    }
    try {
      const ref = doc(db, "users", currentUser.uid, "dashboard", "state");
      // Full-document replace (no merge: true) ensures deleted habitLogs, sleepEntries,
      // and cleared optional task fields (e.g. completedAt, microStep) are removed cleanly.
      await setDoc(ref, next);
      removeFromQueue(DASHBOARD_OP_KEY);
      return "firestore";
    } catch (err) {
      const message = formatFirebaseError(err);
      enqueueSync({
        opKey: DASHBOARD_OP_KEY,
        kind: "dashboard",
        payload: next as unknown as Record<string, unknown>,
        lastError: message,
      });
      throw new Error(`Queued offline (cloud sync failed): ${message}`);
    }
  }

  return "local";
}

export async function clearDashboardStorage(): Promise<DashboardState> {
  const fresh = createEmptyDashboardState();
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_DASHBOARD_STORAGE_KEY);
  }
  return fresh;
}

export function subscribeDashboardState(
  onUpdate: (result: DashboardLoadResult) => void,
  onError?: (err: unknown) => void
): () => void {
  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;

  if (!db || !currentUser || !isAuthorizedOwner(currentUser)) {
    return () => {};
  }

  const ref = doc(db, "users", currentUser.uid, "dashboard", "state");
  return onSnapshot(
    ref,
    (snap) => {
      if (hasPendingSync(DASHBOARD_OP_KEY)) return;
      if (snap.exists()) {
        const state = sanitizeDashboardState(snap.data() as Partial<DashboardState>);
        writeLocalDashboard(state);
        onUpdate({ state, source: "firestore" });
      }
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

// --- Pure derived analytics selectors (zero mock data) ---

export function computeLevelSummary(state: DashboardState): LevelSummary {
  const totalXp = state.xpEvents.reduce((sum, event) => sum + Math.max(0, event.xp), 0);
  const level = Math.floor(totalXp / LEVEL_XP_STEP) + 1;
  const currentLevelXp = totalXp % LEVEL_XP_STEP;
  const progressPercent = Math.round((currentLevelXp / LEVEL_XP_STEP) * 100);

  return {
    totalXp,
    level,
    currentLevelXp,
    nextLevelXp: LEVEL_XP_STEP,
    progressPercent,
  };
}

export function computeTransformationSummary(
  startDate: string,
  referenceDate: string = getTodayKey()
): TransformationSummary {
  const delta = diffDays(startDate, referenceDate);
  if (delta < 0) {
    return {
      startDate,
      dayNumber: 0,
      totalDays: TRANSFORMATION_TOTAL_DAYS,
      daysRemaining: TRANSFORMATION_TOTAL_DAYS,
      percent: 0,
      hasStarted: false,
      isComplete: false,
    };
  }

  const rawDay = delta + 1;
  const dayNumber = Math.min(rawDay, TRANSFORMATION_TOTAL_DAYS);
  const daysRemaining = Math.max(0, TRANSFORMATION_TOTAL_DAYS - dayNumber);
  const percent = Math.min(100, Math.round((dayNumber / TRANSFORMATION_TOTAL_DAYS) * 100));

  return {
    startDate,
    dayNumber,
    totalDays: TRANSFORMATION_TOTAL_DAYS,
    daysRemaining,
    percent,
    hasStarted: true,
    isComplete: rawDay >= TRANSFORMATION_TOTAL_DAYS,
  };
}

export function computeDailyCompletion(
  state: DashboardState,
  dateKey: string
): DailyCompletionSummary {
  const dayTasks = state.tasks.filter((task) => task.dueDate === dateKey);
  const tasksDone = dayTasks.filter((task) => task.status === "completed").length;
  const tasksTotal = dayTasks.length;

  const activeHabits = state.habits;
  const completedHabitIds = new Set(state.habitLogs[dateKey] ?? []);
  const habitsDone = activeHabits.filter((habit) => completedHabitIds.has(habit.id)).length;
  const habitsTotal = activeHabits.length;

  const completedCount = tasksDone + habitsDone;
  const totalCount = tasksTotal + habitsTotal;

  return {
    completedCount,
    totalCount,
    percent: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : null,
    tasksDone,
    tasksTotal,
    habitsDone,
    habitsTotal,
  };
}

export function hasActivityOnDate(state: DashboardState, dateKey: string): boolean {
  const completedTask = state.tasks.some(
    (task) => task.dueDate === dateKey && task.status === "completed"
  );
  if (completedTask) return true;

  const completedHabit = (state.habitLogs[dateKey] ?? []).length > 0;
  if (completedHabit) return true;

  const hadFocusSession = state.focusSessions.some((session) => session.date === dateKey);
  if (hadFocusSession) return true;

  const loggedSleep = Boolean(state.sleepEntries[dateKey]);
  if (loggedSleep) return true;

  const loggedWeight = state.weightEntries.some((entry) => entry.date === dateKey);
  if (loggedWeight) return true;

  return false;
}

export function computeCurrentStreak(
  state: DashboardState,
  todayKey: string = getTodayKey()
): number {
  let streak = 0;
  let cursor = todayKey;

  // If user hasn't logged anything yet today, allow streak to continue from yesterday.
  if (!hasActivityOnDate(state, cursor)) {
    const yesterday = shiftDateKey(todayKey, -1);
    if (!hasActivityOnDate(state, yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  while (streak < 3650 && hasActivityOnDate(state, cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return streak;
}

export function computeWeeklyActivity(
  state: DashboardState,
  endDateKey: string
): WeeklyActivityPoint[] {
  const days = getLastNDays(endDateKey, 7);

  return days.map((date) => {
    const tasksCompleted = state.tasks.filter(
      (task) => task.dueDate === date && task.status === "completed"
    ).length;

    const validHabitIds = new Set(state.habits.map((h) => h.id));
    const habitsCompleted = (state.habitLogs[date] ?? []).filter((id) =>
      validHabitIds.has(id)
    ).length;

    const xpEarned = state.xpEvents
      .filter((event) => event.date === date)
      .reduce((sum, event) => sum + event.xp, 0);

    return {
      date,
      label: formatWeekdayShort(date),
      shortDate: formatMonthDay(date),
      tasksCompleted,
      habitsCompleted,
      xpEarned,
      totalActions: tasksCompleted + habitsCompleted,
    };
  });
}

export function computeSleepAverage(
  state: DashboardState,
  endDateKey: string,
  daysCount: number = 7
): { avgHours: number | null; avgQuality: number | null; count: number } {
  const keys = getLastNDays(endDateKey, daysCount);
  const entries = keys
    .map((key) => state.sleepEntries[key])
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  if (entries.length === 0) {
    return { avgHours: null, avgQuality: null, count: 0 };
  }

  const totalHours = entries.reduce((sum, e) => sum + e.durationHours, 0);
  const totalQuality = entries.reduce((sum, e) => sum + e.quality, 0);

  return {
    avgHours: Number((totalHours / entries.length).toFixed(1)),
    avgQuality: Number((totalQuality / entries.length).toFixed(1)),
    count: entries.length,
  };
}

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
