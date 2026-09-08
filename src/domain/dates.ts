import type { DateKey, MonthKey, WeekKey } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local-time date key for a Date. */
export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse a date key into a local-midnight Date. */
export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now);
}

export function addDays(key: DateKey, days: number): DateKey {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

/** Signed number of days from `a` to `b`. */
export function daysBetween(a: DateKey, b: DateKey): number {
  const ms = fromDateKey(b).getTime() - fromDateKey(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function isBefore(a: DateKey, b: DateKey): boolean {
  return a < b;
}

export function isAfter(a: DateKey, b: DateKey): boolean {
  return a > b;
}

export function maxKey(a: DateKey, b: DateKey): DateKey {
  return a > b ? a : b;
}

export function minKey(a: DateKey, b: DateKey): DateKey {
  return a < b ? a : b;
}

/** 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(key: DateKey): number {
  return fromDateKey(key).getDay();
}

/** Start of the week (Monday by default) as a date key. */
export function startOfWeek(key: DateKey, weekStartsOn: 0 | 1 = 1): DateKey {
  const dow = dayOfWeek(key);
  const diff = (dow - weekStartsOn + 7) % 7;
  return addDays(key, -diff);
}

export function endOfWeek(key: DateKey, weekStartsOn: 0 | 1 = 1): DateKey {
  return addDays(startOfWeek(key, weekStartsOn), 6);
}

/** Week key derived from the week's start date, e.g. "2026-W37". */
export function weekKeyOf(key: DateKey, weekStartsOn: 0 | 1 = 1): WeekKey {
  const start = startOfWeek(key, weekStartsOn);
  // ISO-ish week number relative to the Thursday of the week.
  const thursday = fromDateKey(addDays(start, 3));
  const year = thursday.getFullYear();
  const jan1 = new Date(year, 0, 1);
  const week = Math.ceil(
    ((thursday.getTime() - jan1.getTime()) / 86_400_000 + jan1.getDay() + 1) /
      7,
  );
  return `${year}-W${pad(week)}`;
}

export function monthKeyOf(key: DateKey): MonthKey {
  return key.slice(0, 7);
}

export function startOfMonth(key: DateKey): DateKey {
  return `${key.slice(0, 7)}-01`;
}

export function daysInMonth(key: DateKey): number {
  const d = fromDateKey(key);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** Inclusive range of date keys from `from` to `to`. */
export function dateRange(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  if (from > to) return out;
  let cur = from;
  while (cur <= to) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

/** Last `n` days ending at `end` (inclusive), oldest first. */
export function lastNDays(end: DateKey, n: number): DateKey[] {
  return dateRange(addDays(end, -(n - 1)), end);
}

export function formatDate(
  key: DateKey,
  opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
): string {
  return fromDateKey(key).toLocaleDateString(undefined, opts);
}

export function formatWeekday(key: DateKey, style: 'short' | 'long' = 'short') {
  return fromDateKey(key).toLocaleDateString(undefined, { weekday: style });
}

export function formatMonth(key: DateKey): string {
  return fromDateKey(key).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

/** Hour of an ISO timestamp in local time. */
export function hourOf(iso: string): number {
  return new Date(iso).getHours();
}

export function nowISO(now: Date = new Date()): string {
  return now.toISOString();
}

/** Minutes since midnight for "HH:MM". */
export function parseHHMM(value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function formatHHMM(minutes: number): string {
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
}

/** Human duration, e.g. 95 → "1h 35m". */
export function formatMinutes(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

export function relativeDay(key: DateKey, today: DateKey): string {
  const diff = daysBetween(today, key);
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  if (diff === 1) return 'Tomorrow';
  return formatDate(key, { weekday: 'short', month: 'short', day: 'numeric' });
}
