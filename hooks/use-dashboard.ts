"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STARTER_HABIT_TEMPLATES, XP_REWARDS } from "@/lib/constants/dashboard";
import {
  computeSleepHours,
  getTodayKey,
  isValidDateKey,
} from "@/lib/date";
import {
  clearDashboardStorage,
  computeCurrentStreak,
  computeDailyCompletion,
  computeLevelSummary,
  computeSleepAverage,
  computeTransformationSummary,
  computeWeeklyActivity,
  createEmptyDashboardState,
  createId,
  loadDashboardState,
  persistDashboardState,
  subscribeDashboardState,
} from "@/lib/services/dashboard-service";
import { formatFirebaseError } from "@/lib/firebase/errors";
import { omitRecordKeys } from "@/lib/firebase/sanitize";
import type {
  DashboardState,
  HabitItem,
  LifeCategory,
  ProgressItem,
  ProgressPillar,
  SleepEntry,
  StorageSource,
  TaskItem,
  TaskPriority,
  WeightEntry,
  XpEvent,
} from "@/types";

export interface AddTaskInput {
  title: string;
  category: LifeCategory;
  priority: TaskPriority;
  dueDate: string;
  microStep?: string;
}

export interface LogWeightInput {
  date: string;
  weightKg: number;
  note?: string;
}

export interface LogSleepInput {
  date: string;
  bedtime: string;
  wakeTime: string;
  quality: number;
  note?: string;
}

export interface AddProgressInput {
  pillar: ProgressPillar;
  title: string;
  current: number;
  target: number;
  unit: string;
  note?: string;
}

function makeXpEvent(
  date: string,
  type: XpEvent["type"],
  label: string,
  customId?: string
): XpEvent {
  return {
    id: customId ?? createId("xp"),
    date,
    type,
    label,
    xp: XP_REWARDS[type],
    createdAt: new Date().toISOString(),
  };
}

export function useDashboard() {
  const [state, setState] = useState<DashboardState>(() => createEmptyDashboardState());
  const stateRef = useRef<DashboardState>(state);
  const [source, setSource] = useState<StorageSource>("local");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey());
  const [selectedDate, setSelectedDateState] = useState<string>(() => getTodayKey());

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let active = true;
    const today = getTodayKey();
    setTodayKey(today);
    setSelectedDateState(today);

    loadDashboardState()
      .then((result) => {
        if (!active) return;
        stateRef.current = result.state;
        setState(result.state);
        setSource(result.source);
      })
      .catch((err) => {
        if (!active) return;
        setError(formatFirebaseError(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const unsubscribe = subscribeDashboardState(
      (result) => {
        if (!active) return;
        stateRef.current = result.state;
        setState(result.state);
        setSource(result.source);
      },
      (err) => {
        if (!active) return;
        setError(formatFirebaseError(err));
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Keep persistence outside setState updater to prevent Strict Mode double writes.
  const commit = useCallback((updater: (prev: DashboardState) => DashboardState) => {
    setError(null);
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    void persistDashboardState(next)
      .then((savedSource) => setSource(savedSource))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to save changes.")
      );
  }, []);

  const setSelectedDate = useCallback(
    (dateKey: string) => {
      if (!isValidDateKey(dateKey)) return;
      // Do not navigate into future dates for history view
      if (dateKey > todayKey) {
        setSelectedDateState(todayKey);
        return;
      }
      setSelectedDateState(dateKey);
    },
    [todayKey]
  );

  // --- Tasks ---
  const addTask = useCallback(
    (input: AddTaskInput): TaskItem | null => {
      const title = input.title.trim();
      if (!title) return null;
      const dueDate = isValidDateKey(input.dueDate) ? input.dueDate : selectedDate;
      const task: TaskItem = {
        id: createId("task"),
        title,
        category: input.category,
        priority: input.priority,
        dueDate,
        status: "todo",
        microStep: input.microStep?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        tasks: [task, ...prev.tasks],
      }));
      return task;
    },
    [commit, selectedDate]
  );

  const toggleTaskComplete = useCallback(
    (taskId: string) => {
      commit((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target) return prev;

        const completing = target.status !== "completed";
        const xpId = `xp_task_done_${taskId}`;
        const nextTasks: TaskItem[] = prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          if (completing) {
            return {
              ...task,
              status: "completed",
              completedAt: new Date().toISOString(),
            };
          }
          const { completedAt: _removed, ...rest } = task;
          void _removed;
          return {
            ...rest,
            status: task.startedAt ? "started" : "todo",
          };
        });

        let nextXp = prev.xpEvents.filter((event) => event.id !== xpId);
        if (completing) {
          nextXp = [
            makeXpEvent(target.dueDate, "task_completed", `Completed: ${target.title}`, xpId),
            ...nextXp,
          ];
        }

        return {
          ...prev,
          tasks: nextTasks,
          xpEvents: nextXp,
        };
      });
    },
    [commit]
  );

  const rescheduleTaskToDate = useCallback(
    (taskId: string, nextDate: string) => {
      if (!isValidDateKey(nextDate)) return;
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === taskId ? { ...task, dueDate: nextDate } : task
        ),
      }));
    },
    [commit]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((task) => task.id !== taskId),
        xpEvents: prev.xpEvents.filter(
          (event) =>
            event.id !== `xp_task_done_${taskId}` &&
            event.id !== `xp_task_start_${taskId}`
        ),
      }));
    },
    [commit]
  );

  // --- START NOW focus flow ---
  const recordStartNowOutcome = useCallback(
    (params: {
      taskId: string;
      taskTitle: string;
      microStep: string;
      durationSeconds: number;
      outcome: "started" | "completed";
    }) => {
      const nowIso = new Date().toISOString();
      const sessionDate = selectedDate;

      commit((prev) => {
        const target = prev.tasks.find((t) => t.id === params.taskId);
        const xpStartId = `xp_task_start_${params.taskId}`;
        const xpDoneId = `xp_task_done_${params.taskId}`;

        const nextTasks: TaskItem[] = prev.tasks.map((task) => {
          if (task.id !== params.taskId) return task;
          return {
            ...task,
            microStep: params.microStep.trim() || task.microStep,
            startedAt: task.startedAt ?? nowIso,
            status: params.outcome === "completed" ? "completed" : "started",
            completedAt:
              params.outcome === "completed" ? nowIso : task.completedAt,
          };
        });

        let nextXp = [...prev.xpEvents];
        const eventDate = target?.dueDate ?? sessionDate;

        if (!nextXp.some((e) => e.id === xpStartId)) {
          nextXp = [
            makeXpEvent(eventDate, "task_started", `Started: ${params.taskTitle}`, xpStartId),
            ...nextXp,
          ];
        }

        if (params.outcome === "completed" && !nextXp.some((e) => e.id === xpDoneId)) {
          nextXp = [
            makeXpEvent(eventDate, "task_completed", `Completed: ${params.taskTitle}`, xpDoneId),
            ...nextXp,
          ];
        }

        const session = {
          id: createId("focus"),
          taskId: params.taskId,
          taskTitle: params.taskTitle,
          microStep: params.microStep.trim(),
          date: sessionDate,
          durationSeconds: Math.max(0, Math.round(params.durationSeconds)),
          outcome: params.outcome,
          createdAt: nowIso,
        };

        return {
          ...prev,
          tasks: nextTasks,
          focusSessions: [session, ...prev.focusSessions],
          xpEvents: nextXp,
        };
      });
    },
    [commit, selectedDate]
  );

  // --- Habits ---
  const addHabit = useCallback(
    (title: string, category: LifeCategory): boolean => {
      const clean = title.trim();
      if (!clean) return false;
      const habit: HabitItem = {
        id: createId("habit"),
        title: clean,
        category,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        habits: [...prev.habits, habit],
      }));
      return true;
    },
    [commit]
  );

  const addStarterHabits = useCallback(() => {
    commit((prev) => {
      const existingTitles = new Set(prev.habits.map((h) => h.title.toLowerCase()));
      const additions: HabitItem[] = STARTER_HABIT_TEMPLATES.filter(
        (tpl) => !existingTitles.has(tpl.title.toLowerCase())
      ).map((tpl) => ({
        id: createId("habit"),
        title: tpl.title,
        category: tpl.category,
        createdAt: new Date().toISOString(),
      }));
      if (additions.length === 0) return prev;
      return {
        ...prev,
        habits: [...prev.habits, ...additions],
      };
    });
  }, [commit]);

  const toggleHabitForDate = useCallback(
    (habitId: string, dateKey: string = selectedDate) => {
      commit((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) return prev;

        const currentIds = prev.habitLogs[dateKey] ?? [];
        const isDone = currentIds.includes(habitId);
        const nextIds = isDone
          ? currentIds.filter((id) => id !== habitId)
          : [...currentIds, habitId];

        const xpId = `xp_habit_${habitId}_${dateKey}`;
        let nextXp = prev.xpEvents.filter((event) => event.id !== xpId);
        if (!isDone) {
          nextXp = [
            makeXpEvent(dateKey, "habit_completed", `Habit: ${habit.title}`, xpId),
            ...nextXp,
          ];
        }

        const nextHabitLogs =
          nextIds.length === 0
            ? omitRecordKeys(prev.habitLogs, [dateKey])
            : { ...prev.habitLogs, [dateKey]: nextIds };

        return {
          ...prev,
          habitLogs: nextHabitLogs,
          xpEvents: nextXp,
        };
      });
    },
    [commit, selectedDate]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      commit((prev) => {
        const nextHabitLogs: Record<string, string[]> = {};
        Object.entries(prev.habitLogs).forEach(([date, ids]) => {
          const filtered = ids.filter((id) => id !== habitId);
          if (filtered.length > 0) {
            nextHabitLogs[date] = filtered;
          }
        });
        return {
          ...prev,
          habits: prev.habits.filter((h) => h.id !== habitId),
          habitLogs: nextHabitLogs,
          xpEvents: prev.xpEvents.filter((e) => !e.id.startsWith(`xp_habit_${habitId}_`)),
        };
      });
    },
    [commit]
  );

  // --- Weight ---
  const logWeight = useCallback(
    (input: LogWeightInput): { ok: boolean; error?: string } => {
      if (!isValidDateKey(input.date)) {
        return { ok: false, error: "Choose a valid date." };
      }
      if (!Number.isFinite(input.weightKg) || input.weightKg < 30 || input.weightKg > 300) {
        return { ok: false, error: "Enter a weight between 30 kg and 300 kg." };
      }

      const rounded = Number(input.weightKg.toFixed(1));
      const entry: WeightEntry = {
        id: createId("wt"),
        date: input.date,
        weightKg: rounded,
        note: input.note?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };

      commit((prev) => {
        // Replace entry for same date to keep one clean daily weigh-in
        const filtered = prev.weightEntries.filter((w) => w.date !== input.date);
        const sorted = [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date));
        const xpId = `xp_weight_${input.date}`;
        const hasXp = prev.xpEvents.some((e) => e.id === xpId);
        return {
          ...prev,
          weightEntries: sorted,
          xpEvents: hasXp
            ? prev.xpEvents
            : [makeXpEvent(input.date, "weight_logged", `Weigh-in: ${rounded} kg`, xpId), ...prev.xpEvents],
        };
      });

      return { ok: true };
    },
    [commit]
  );

  const deleteWeight = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.weightEntries.find((w) => w.id === id);
        return {
          ...prev,
          weightEntries: prev.weightEntries.filter((w) => w.id !== id),
          xpEvents: target
            ? prev.xpEvents.filter((e) => e.id !== `xp_weight_${target.date}`)
            : prev.xpEvents,
        };
      });
    },
    [commit]
  );

  // --- Sleep ---
  const logSleep = useCallback(
    (input: LogSleepInput): { ok: boolean; error?: string } => {
      if (!isValidDateKey(input.date)) {
        return { ok: false, error: "Choose a valid date." };
      }
      const durationHours = computeSleepHours(input.bedtime, input.wakeTime);
      if (durationHours === null) {
        return { ok: false, error: "Enter valid bedtime and wake times (up to 18 hrs)." };
      }
      const quality = Math.min(5, Math.max(1, Math.round(input.quality)));

      const entry: SleepEntry = {
        date: input.date,
        bedtime: input.bedtime,
        wakeTime: input.wakeTime,
        durationHours,
        quality,
        note: input.note?.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };

      commit((prev) => {
        const xpId = `xp_sleep_${input.date}`;
        const hasXp = prev.xpEvents.some((e) => e.id === xpId);
        return {
          ...prev,
          sleepEntries: {
            ...prev.sleepEntries,
            [input.date]: entry,
          },
          xpEvents: hasXp
            ? prev.xpEvents
            : [makeXpEvent(input.date, "sleep_logged", `Sleep logged: ${durationHours}h`, xpId), ...prev.xpEvents],
        };
      });

      return { ok: true };
    },
    [commit]
  );

  const deleteSleepEntry = useCallback(
    (dateKey: string) => {
      commit((prev) => ({
        ...prev,
        sleepEntries: omitRecordKeys(prev.sleepEntries, [dateKey]),
        xpEvents: prev.xpEvents.filter((e) => e.id !== `xp_sleep_${dateKey}`),
      }));
    },
    [commit]
  );

  // --- Academic & Career Progress ---
  const addProgressItem = useCallback(
    (input: AddProgressInput): { ok: boolean; error?: string } => {
      const title = input.title.trim();
      const unit = input.unit.trim() || "units";
      if (!title) return { ok: false, error: "Enter a title." };
      if (!Number.isFinite(input.target) || input.target <= 0) {
        return { ok: false, error: "Target must be greater than 0." };
      }
      const current = Math.max(0, Number.isFinite(input.current) ? input.current : 0);

      const item: ProgressItem = {
        id: createId("prog"),
        pillar: input.pillar,
        title,
        current,
        target: input.target,
        unit,
        note: input.note?.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };

      commit((prev) => ({
        ...prev,
        progressItems: [item, ...prev.progressItems],
      }));
      return { ok: true };
    },
    [commit]
  );

  const adjustProgressItem = useCallback(
    (id: string, delta: number) => {
      commit((prev) => {
        const target = prev.progressItems.find((item) => item.id === id);
        if (!target) return prev;
        const nextCurrent = Math.max(0, Math.min(target.target, Number((target.current + delta).toFixed(1))));
        const updated = nextCurrent !== target.current;
        const nextItems = prev.progressItems.map((item) =>
          item.id === id
            ? { ...item, current: nextCurrent, updatedAt: new Date().toISOString() }
            : item
        );

        const nextXp =
          updated && delta > 0
            ? [
                makeXpEvent(selectedDate, "progress_updated", `Progress: ${target.title}`),
                ...prev.xpEvents,
              ]
            : prev.xpEvents;

        return {
          ...prev,
          progressItems: nextItems,
          xpEvents: nextXp,
        };
      });
    },
    [commit, selectedDate]
  );

  const deleteProgressItem = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        progressItems: prev.progressItems.filter((item) => item.id !== id),
      }));
    },
    [commit]
  );

  // --- Transformation Start Date ---
  const setTransformationStartDate = useCallback(
    (dateKey: string): boolean => {
      if (!isValidDateKey(dateKey)) return false;
      commit((prev) => ({
        ...prev,
        transformationStartDate: dateKey,
      }));
      return true;
    },
    [commit]
  );

  const resetAllDashboard = useCallback(async () => {
    const fresh = await clearDashboardStorage();
    setState(fresh);
    setSource("local");
  }, []);

  // --- Derived memoized views ---
  const selectedDayTasks = useMemo(
    () =>
      state.tasks
        .filter((task) => task.dueDate === selectedDate)
        .sort((a, b) => {
          const order = { todo: 0, started: 1, completed: 2 };
          if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
          const pOrder = { high: 0, medium: 1, low: 2 };
          return pOrder[a.priority] - pOrder[b.priority];
        }),
    [state.tasks, selectedDate]
  );

  const upcomingTasks = useMemo(
    () =>
      state.tasks
        .filter((task) => task.dueDate > selectedDate && task.status !== "completed")
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [state.tasks, selectedDate]
  );

  const dailyCompletion = useMemo(
    () => computeDailyCompletion(state, selectedDate),
    [state, selectedDate]
  );

  const levelSummary = useMemo(() => computeLevelSummary(state), [state]);

  const currentStreak = useMemo(
    () => computeCurrentStreak(state, todayKey),
    [state, todayKey]
  );

  const transformation = useMemo(
    () => computeTransformationSummary(state.transformationStartDate, todayKey),
    [state.transformationStartDate, todayKey]
  );

  const weeklyActivity = useMemo(
    () => computeWeeklyActivity(state, selectedDate),
    [state, selectedDate]
  );

  const sleepForSelectedDate = state.sleepEntries[selectedDate] ?? null;

  const sleepAverage7d = useMemo(
    () => computeSleepAverage(state, selectedDate, 7),
    [state, selectedDate]
  );

  const focusSessionsForSelectedDate = useMemo(
    () => state.focusSessions.filter((s) => s.date === selectedDate),
    [state.focusSessions, selectedDate]
  );

  const isViewingHistory = selectedDate < todayKey;

  return {
    state,
    source,
    isLoading,
    error,
    todayKey,
    selectedDate,
    isViewingHistory,
    setSelectedDate,
    selectedDayTasks,
    upcomingTasks,
    dailyCompletion,
    levelSummary,
    currentStreak,
    transformation,
    weeklyActivity,
    sleepForSelectedDate,
    sleepAverage7d,
    focusSessionsForSelectedDate,
    // Mutations
    addTask,
    toggleTaskComplete,
    rescheduleTaskToDate,
    deleteTask,
    recordStartNowOutcome,
    addHabit,
    addStarterHabits,
    toggleHabitForDate,
    deleteHabit,
    logWeight,
    deleteWeight,
    logSleep,
    deleteSleepEntry,
    addProgressItem,
    adjustProgressItem,
    deleteProgressItem,
    setTransformationStartDate,
    resetAllDashboard,
  };
}
