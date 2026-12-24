"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Check, Clock, Send } from "lucide-react";
import { useModuleStore } from "@/hooks/use-module-store";
import { APP_TIMEZONE } from "@/lib/date";
import {
  createDefaultRemindersState,
  displayLocalNotification,
  getNotificationPermission,
  requestExplicitNotificationPermission,
  sanitizeRemindersState,
  type ReminderId,
  type RemindersState,
} from "@/lib/services/reminders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const REMINDER_ORDER: ReadonlyArray<ReminderId> = [
  "daily",
  "habit",
  "study",
  "sleep",
];

export function RemindersPanel() {
  const store = useModuleStore<RemindersState>(
    "reminders",
    createDefaultRemindersState,
    sanitizeRemindersState
  );
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setPermission(getNotificationPermission());
  }, []);

  const handleRequestPermission = async () => {
    setNotice(null);
    const next = await requestExplicitNotificationPermission();
    setPermission(next);
    if (next === "granted") {
      setNotice("Notifications enabled. Toggle any reminders below to activate them.");
    } else if (next === "denied") {
      setNotice("Notifications are blocked by your browser. Re-enable them in site settings if you change your mind.");
    }
  };

  const handleTestNotification = async () => {
    setNotice(null);
    const sent = await displayLocalNotification({
      title: "LOCK IN · Notifications Active",
      body: "Your private IST reminders are ready.",
      tag: "lock-in-test",
      route: "/settings",
    });
    setNotice(
      sent
        ? "Test notification displayed."
        : "Could not display notification. Check browser notification permission."
    );
  };

  const updateRule = (id: ReminderId, patch: Partial<RemindersState["rules"][ReminderId]>) => {
    store.update((prev) => ({
      ...prev,
      rules: {
        ...prev.rules,
        [id]: {
          ...prev.rules[id],
          ...patch,
        },
      },
      updatedAt: new Date().toISOString(),
    }));
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-accent" />
            <CardTitle>Notifications & Reminders ({APP_TIMEZONE})</CardTitle>
          </div>
          <Badge
            variant={
              permission === "granted"
                ? "accent"
                : permission === "denied"
                ? "destructive"
                : "subtle"
            }
          >
            {permission === "granted" && "Permission granted"}
            {permission === "denied" && "Blocked"}
            {permission === "default" && "Not requested"}
            {permission === "unsupported" && "Unsupported"}
          </Badge>
        </div>
        <CardDescription>
          LOCK IN never sends notifications without your explicit permission. All schedules use {APP_TIMEZONE} (IST).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {permission !== "granted" && permission !== "unsupported" && (
            <Button type="button" size="sm" onClick={() => void handleRequestPermission()}>
              <BellRing className="h-3.5 w-3.5" />
              Enable Notifications
            </Button>
          )}
          {permission === "granted" && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => void handleTestNotification()}
            >
              <Send className="h-3.5 w-3.5" />
              Send Test Notification
            </Button>
          )}
          {permission === "unsupported" && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <BellOff className="h-3.5 w-3.5" />
              This browser does not support Web Notifications.
            </span>
          )}
        </div>

        {notice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-accent/25 bg-accent-soft px-3.5 py-2.5 text-xs text-accent"
          >
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          {REMINDER_ORDER.map((id) => {
            const rule = store.data.rules[id];
            return (
              <div
                key={id}
                className="rounded-xl border border-border bg-surface p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-foreground">{rule.label}</p>
                    <p className="text-[11px] text-muted-subtle">{rule.description}</p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs text-muted cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      disabled={permission !== "granted"}
                      onChange={(e) => updateRule(id, { enabled: e.target.checked })}
                      className="accent-[#A3FF65]"
                    />
                    <span>{rule.enabled ? "On" : "Off"}</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-muted-subtle shrink-0" />
                  <Input
                    type="time"
                    value={rule.time}
                    aria-label={`${rule.label} reminder time in IST`}
                    onChange={(e) => updateRule(id, { time: e.target.value })}
                    className="h-8 w-28 text-xs"
                  />
                  <span className="text-[11px] text-muted-subtle">IST daily</span>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] leading-relaxed text-muted-subtle">
          Note: Web-only local reminders trigger while LOCK IN is open in a browser tab or installed PWA window (and fire at most once per IST day). Background push when the app is fully closed requires a Web Push server key (VAPID) later.
        </p>
      </CardContent>
    </Card>
  );
}
