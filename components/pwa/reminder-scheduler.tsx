"use client";

import { useEffect } from "react";
import { getKolkataDateKey } from "@/lib/date";
import { loadModuleData, saveModuleData } from "@/lib/services/storage-adapter";
import {
  createDefaultRemindersState,
  displayLocalNotification,
  findDueReminders,
  getNotificationPermission,
  sanitizeRemindersState,
} from "@/lib/services/reminders";

/**
 * Checks configured Asia/Kolkata reminders every 30s while the app is open.
 * STRICT RULE: Never requests permission automatically and never fires unless
 * Notification.permission === "granted" AND the reminder is explicitly enabled.
 */
export function ReminderScheduler() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const tick = async () => {
      if (getNotificationPermission() !== "granted") return;

      const { data: state } = await loadModuleData(
        "reminders",
        createDefaultRemindersState,
        sanitizeRemindersState
      );

      const now = new Date();
      const due = findDueReminders(state, now);
      if (due.length === 0) return;

      const todayIst = getKolkataDateKey(now);
      const nextFired = { ...state.lastFiredDate };
      let firedAny = false;

      for (const rule of due) {
        const shown = await displayLocalNotification({
          title: rule.title,
          body: rule.body,
          tag: `lock-in-${rule.id}-${todayIst}`,
          route: rule.route,
        });
        if (shown) {
          nextFired[rule.id] = todayIst;
          firedAny = true;
        }
      }

      if (firedAny) {
        await saveModuleData("reminders", {
          ...state,
          lastFiredDate: nextFired,
          updatedAt: now.toISOString(),
        });
      }
    };

    const initial = window.setTimeout(() => void tick(), 3000);
    const interval = window.setInterval(() => void tick(), 30_000);

    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);

  return null;
}
