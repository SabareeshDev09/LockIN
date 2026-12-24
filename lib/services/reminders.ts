import { APP_TIMEZONE, getKolkataDateKey } from "@/lib/date";

export type ReminderId = "daily" | "habit" | "study" | "sleep";

export interface ReminderRule {
  id: ReminderId;
  label: string;
  description: string;
  enabled: boolean;
  time: string; // HH:mm in Asia/Kolkata
  title: string;
  body: string;
  route: string;
}

export interface RemindersState {
  timezone: string;
  rules: Record<ReminderId, ReminderRule>;
  lastFiredDate: Partial<Record<ReminderId, string>>; // YYYY-MM-DD (IST) deduplication
  updatedAt: string;
}

export function createDefaultRemindersState(): RemindersState {
  return {
    timezone: APP_TIMEZONE,
    rules: {
      daily: {
        id: "daily",
        label: "Daily Plan",
        description: "Set your top 3 commitments for the day.",
        enabled: false,
        time: "07:30",
        title: "LOCK IN · Plan your day",
        body: "Pick your top 3 priorities and protect your focus early.",
        route: "/",
      },
      habit: {
        id: "habit",
        label: "Habit Check-in",
        description: "Quick nudge for walking and daily anchors.",
        enabled: false,
        time: "17:30",
        title: "LOCK IN · Daily habits",
        body: "Time for your walk or daily non-negotiable check-in.",
        route: "/discipline",
      },
      study: {
        id: "study",
        label: "Study & Career Focus",
        description: "Focused session for SRM Sem 4 or Embedded C.",
        enabled: false,
        time: "19:30",
        title: "LOCK IN · Deep study block",
        body: "Start a 5-minute action on Academics or Career Quest.",
        route: "/career",
      },
      sleep: {
        id: "sleep",
        label: "Sleep Wind-down",
        description: "Support an early bedtime and quality recovery.",
        enabled: false,
        time: "22:00",
        title: "LOCK IN · Wind down for sleep",
        body: "Put screens aside soon to protect your early bedtime.",
        route: "/",
      },
    },
    lastFiredDate: {},
    updatedAt: "",
  };
}

export function sanitizeRemindersState(raw: unknown): RemindersState {
  const base = createDefaultRemindersState();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<RemindersState>;

  const mergeRule = (id: ReminderId): ReminderRule => {
    const incoming = r.rules?.[id];
    const def = base.rules[id];
    if (!incoming || typeof incoming !== "object") return def;
    return {
      ...def,
      enabled: Boolean(incoming.enabled),
      time:
        typeof incoming.time === "string" && /^\d{2}:\d{2}$/.test(incoming.time)
          ? incoming.time
          : def.time,
      title:
        typeof incoming.title === "string" && incoming.title.trim()
          ? incoming.title.trim().slice(0, 80)
          : def.title,
      body:
        typeof incoming.body === "string" && incoming.body.trim()
          ? incoming.body.trim().slice(0, 160)
          : def.body,
    };
  };

  return {
    timezone: APP_TIMEZONE,
    rules: {
      daily: mergeRule("daily"),
      habit: mergeRule("habit"),
      study: mergeRule("study"),
      sleep: mergeRule("sleep"),
    },
    lastFiredDate:
      r.lastFiredDate && typeof r.lastFiredDate === "object"
        ? r.lastFiredDate
        : {},
    updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : "",
  };
}

export function getKolkataHHMM(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestExplicitNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.requestPermission();
}

export async function displayLocalNotification(options: {
  title: string;
  body: string;
  tag: string;
  route?: string;
}): Promise<boolean> {
  if (getNotificationPermission() !== "granted") {
    return false;
  }

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && "showNotification" in reg) {
        await reg.showNotification(options.title, {
          body: options.body,
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          tag: options.tag,
          data: { url: options.route ?? "/" },
        });
        return true;
      }
    }

    new Notification(options.title, {
      body: options.body,
      icon: "/icon-192.png",
      tag: options.tag,
    });
    return true;
  } catch {
    return false;
  }
}

export function findDueReminders(
  state: RemindersState,
  now: Date = new Date()
): ReminderRule[] {
  const todayIst = getKolkataDateKey(now);
  const currentHHMM = getKolkataHHMM(now);
  const due: ReminderRule[] = [];

  (Object.keys(state.rules) as ReminderId[]).forEach((id) => {
    const rule = state.rules[id];
    if (!rule.enabled) return;
    if (state.lastFiredDate[id] === todayIst) return;
    if (rule.time === currentHHMM) {
      due.push(rule);
    }
  });

  return due;
}
