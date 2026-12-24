const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function isValidDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) return false;
  const date = parseDateKey(value);
  return !Number.isNaN(date.getTime()) && toDateKey(date) === value;
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const parts = dateKey.split("-").map(Number);
  const year = parts[0] ?? 1970;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export const APP_TIMEZONE = "Asia/Kolkata";

export function getKolkataDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getKolkataTimeLabel(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/**
 * Returns the Monday (YYYY-MM-DD) representing the ISO week containing `dateKey`.
 */
export function getWeekStartMonday(dateKey: string): string {
  const date = parseDateKey(dateKey);
  // getDay(): Sun=0, Mon=1..Sat=6 -> convert to offset from Monday
  const day = date.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diffToMonday);
  return toDateKey(date);
}

export function getTodayKey(): string {
  return getKolkataDateKey(new Date());
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return toDateKey(date);
}

export function diffDays(startKey: string, endKey: string): number {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const msPerDay = 86_400_000;
  return Math.round((end.getTime() - start.getTime()) / msPerDay);
}

export function getLastNDays(endKey: string, count: number): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    result.push(shiftDateKey(endKey, -i));
  }
  return result;
}

export function formatDateHeading(dateKey: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseDateKey(dateKey));
}

export function formatWeekdayShort(dateKey: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
  }).format(parseDateKey(dateKey));
}

export function formatMonthDay(dateKey: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(parseDateKey(dateKey));
}

export function computeSleepHours(bedtime: string, wakeTime: string): number | null {
  const bedParts = bedtime.split(":").map(Number);
  const wakeParts = wakeTime.split(":").map(Number);
  if (bedParts.length !== 2 || wakeParts.length !== 2) return null;

  const bedH = bedParts[0];
  const bedM = bedParts[1];
  const wakeH = wakeParts[0];
  const wakeM = wakeParts[1];

  if (
    bedH === undefined ||
    bedM === undefined ||
    wakeH === undefined ||
    wakeM === undefined ||
    Number.isNaN(bedH) ||
    Number.isNaN(bedM) ||
    Number.isNaN(wakeH) ||
    Number.isNaN(wakeM)
  ) {
    return null;
  }

  const bedTotal = bedH * 60 + bedM;
  let wakeTotal = wakeH * 60 + wakeM;
  if (wakeTotal <= bedTotal) {
    wakeTotal += 24 * 60;
  }
  const durationMinutes = wakeTotal - bedTotal;
  if (durationMinutes <= 0 || durationMinutes > 18 * 60) return null;
  return Number((durationMinutes / 60).toFixed(1));
}

export function isEarlyBedtime(bedtime: string): boolean {
  const [hStr, mStr] = bedtime.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return false;
  // Early bedtime: between 20:00 and 23:00
  const mins = h * 60 + m;
  return mins >= 20 * 60 && mins <= 23 * 60;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${pad2(mins)}:${pad2(secs)}`;
}
