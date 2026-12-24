"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  loadDashboardState,
  subscribeDashboardState,
} from "@/lib/services/dashboard-service";
import {
  createEmptyAcademics,
  createEmptyBody,
  createEmptyCareer,
  createEmptyEnglish,
  createEmptyFinance,
  createEmptyMind,
  sanitizeAcademics,
  sanitizeBody,
  sanitizeCareer,
  sanitizeEnglish,
  sanitizeFinance,
  sanitizeMind,
} from "@/lib/services/module-schemas";
import {
  loadModuleData,
  saveModuleData,
  subscribeModuleData,
} from "@/lib/services/storage-adapter";
import {
  collectActiveDates,
  computeAchievements,
  computeDeduplicatedXpLedger,
  computeForgivingStreaks,
  computeWeeklyInsights,
  createEmptyProgressSettings,
  sanitizeProgressSettings,
  type AllLockInSources,
} from "@/lib/services/progress-engine";
import { getKolkataDateKey, shiftDateKey } from "@/lib/date";
import { formatFirebaseError } from "@/lib/firebase/errors";
import type { StorageSource } from "@/types";
import type { ProgressEngineSettings } from "@/types/progress";

export function useProgressEngine() {
  const [todayKey, setTodayKey] = useState<string>(() => getKolkataDateKey());
  const [insightEndDate, setInsightEndDate] = useState<string>(() => getKolkataDateKey());
  const [sources, setSources] = useState<AllLockInSources | null>(null);
  const [storageSource, setStorageSource] = useState<StorageSource>("local");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const istToday = getKolkataDateKey();
    setTodayKey(istToday);
    setInsightEndDate((prev) => (prev > istToday ? istToday : prev));

    try {
      const [dash, body, mind, academics, career, english, finance, settings] =
        await Promise.all([
          loadDashboardState(),
          loadModuleData("body", createEmptyBody, sanitizeBody),
          loadModuleData("mind", createEmptyMind, sanitizeMind),
          loadModuleData("academics", createEmptyAcademics, sanitizeAcademics),
          loadModuleData("career", createEmptyCareer, sanitizeCareer),
          loadModuleData("english", createEmptyEnglish, sanitizeEnglish),
          loadModuleData("finance", createEmptyFinance, sanitizeFinance),
          loadModuleData("progress", createEmptyProgressSettings, sanitizeProgressSettings),
        ]);

      setSources({
        dashboard: dash.state,
        body: body.data,
        mind: mind.data,
        academics: academics.data,
        career: career.data,
        english: english.data,
        finance: finance.data,
        settings: settings.data,
      });
      setStorageSource(settings.source);
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadAll();

    const onError = (err: unknown) => {
      if (active) setError(formatFirebaseError(err));
    };

    const unsubscribers = [
      subscribeDashboardState((res) => {
        if (!active) return;
        setSources((prev) => (prev ? { ...prev, dashboard: res.state } : prev));
      }, onError),
      subscribeModuleData("body", sanitizeBody, (res) => {
        if (!active) return;
        setSources((prev) => (prev ? { ...prev, body: res.data } : prev));
      }, onError),
      subscribeModuleData("mind", sanitizeMind, (res) => {
        if (!active) return;
        setSources((prev) => (prev ? { ...prev, mind: res.data } : prev));
      }, onError),
      subscribeModuleData("academics", sanitizeAcademics, (res) => {
        if (!active) return;
        setSources((prev) => (prev ? { ...prev, academics: res.data } : prev));
      }, onError),
      subscribeModuleData("career", sanitizeCareer, (res) => {
        if (!active) return;
        setSources((prev) => (prev ? { ...prev, career: res.data } : prev));
      }, onError),
      subscribeModuleData("english", sanitizeEnglish, (res) => {
        if (!active) return;
        setSources((prev) => (prev ? { ...prev, english: res.data } : prev));
      }, onError),
      subscribeModuleData("finance", sanitizeFinance, (res) => {
        if (!active) return;
        setSources((prev) => (prev ? { ...prev, finance: res.data } : prev));
      }, onError),
      subscribeModuleData("progress", sanitizeProgressSettings, (res) => {
        if (!active) return;
        setStorageSource(res.source);
        setSources((prev) => (prev ? { ...prev, settings: res.data } : prev));
      }, onError),
    ];

    return () => {
      active = false;
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [loadAll]);

  const updateSettings = useCallback(async (nextSettings: ProgressEngineSettings) => {
    setSaving(true);
    setError(null);
    const sanitized = sanitizeProgressSettings({
      ...nextSettings,
      updatedAt: new Date().toISOString(),
    });
    try {
      const savedSource = await saveModuleData("progress", sanitized);
      setStorageSource(savedSource);
      setSources((prev) => (prev ? { ...prev, settings: sanitized } : prev));
      return true;
    } catch (err) {
      setError(formatFirebaseError(err));
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const resetSettings = useCallback(async () => {
    const defaults = createEmptyProgressSettings();
    return updateSettings(defaults);
  }, [updateSettings]);

  const shiftInsightWeek = useCallback(
    (deltaDays: number) => {
      setInsightEndDate((prev) => {
        const next = shiftDateKey(prev, deltaDays);
        return next > todayKey ? todayKey : next;
      });
    },
    [todayKey]
  );

  const computed = useMemo(() => {
    if (!sources) return null;
    const activeDates = collectActiveDates(sources);
    const xp = computeDeduplicatedXpLedger(sources, activeDates);
    const streaks = computeForgivingStreaks(
      activeDates,
      sources.settings.targets.activeDaysPerWeek,
      sources.settings.targets.streakGraceDaysPerWeek,
      todayKey
    );
    const achievements = computeAchievements(sources, activeDates, streaks);
    const insights = computeWeeklyInsights(sources, insightEndDate);
    return { activeDates, xp, streaks, achievements, insights };
  }, [sources, todayKey, insightEndDate]);

  return {
    todayKey,
    insightEndDate,
    setInsightEndDate,
    shiftInsightWeek,
    sources,
    computed,
    storageSource,
    isLoading,
    saving,
    error,
    refresh: loadAll,
    updateSettings,
    resetSettings,
  };
}
