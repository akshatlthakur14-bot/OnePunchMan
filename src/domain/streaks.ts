import type {
  DateKey,
  DaySummary,
  DayStatus,
  Habit,
  HabitCompletion,
  ShieldUse,
  StreakState,
} from './types';
import { addDays, dateRange, startOfWeek, todayKey } from './dates';
import { completionKey, isDueOn } from './schedule';

export const STREAK_MILESTONES = [7, 30, 100, 365] as const;

export interface ActivityIndex {
  completionsByKey: Map<string, HabitCompletion>;
  completionsByDate: Map<DateKey, HabitCompletion[]>;
  shieldedDates: Set<DateKey>;
}

export function buildActivityIndex(
  completions: readonly HabitCompletion[],
  shields: readonly ShieldUse[] = [],
): ActivityIndex {
  const byKey = new Map<string, HabitCompletion>();
  const byDate = new Map<DateKey, HabitCompletion[]>();
  for (const c of completions) {
    byKey.set(completionKey(c.habitId, c.date), c);
    const list = byDate.get(c.date);
    if (list) list.push(c);
    else byDate.set(c.date, [c]);
  }
  return {
    completionsByKey: byKey,
    completionsByDate: byDate,
    shieldedDates: new Set(shields.map((s) => s.date)),
  };
}

/** Habits due on a date. */
export function dueHabitsOn(
  habits: readonly Habit[],
  date: DateKey,
  index: ActivityIndex,
  weekStartsOn: 0 | 1 = 1,
): Habit[] {
  return habits.filter((h) =>
    isDueOn(h, date, index.completionsByKey, weekStartsOn),
  );
}

export function summarizeDay(
  habits: readonly Habit[],
  date: DateKey,
  index: ActivityIndex,
  weekStartsOn: 0 | 1 = 1,
): DaySummary {
  const due = dueHabitsOn(habits, date, index, weekStartsOn);
  const completions = index.completionsByDate.get(date) ?? [];
  const completedDue = due.filter((h) =>
    index.completionsByKey.has(completionKey(h.id, date)),
  ).length;
  const xp = completions.reduce((s, c) => s + c.xp, 0);
  let status: DayStatus;
  if (due.length === 0 && completions.length === 0) status = 'none';
  else if (completedDue >= due.length && due.length > 0) status = 'perfect';
  else if (completions.length > 0) status = 'partial';
  else if (index.shieldedDates.has(date)) status = 'shielded';
  else status = 'missed';
  return { date, status, completed: completedDue, due: due.length, xp };
}

/** A day keeps the streak alive if the user completed at least one habit or used a shield. */
export function isStreakDay(
  date: DateKey,
  index: ActivityIndex,
  habits: readonly Habit[],
  weekStartsOn: 0 | 1 = 1,
): boolean {
  const done = index.completionsByDate.get(date);
  if (done && done.length > 0) return true;
  if (index.shieldedDates.has(date)) return true;
  // Days with nothing due (e.g. a rest day) do not break the streak.
  return dueHabitsOn(habits, date, index, weekStartsOn).length === 0;
}

/** Earliest date that matters for streak computation. */
function earliestDate(habits: readonly Habit[], index: ActivityIndex): DateKey {
  let min: DateKey | undefined;
  for (const h of habits) if (!min || h.startDate < min) min = h.startDate;
  for (const d of index.completionsByDate.keys()) if (!min || d < min) min = d;
  return min ?? todayKey();
}

export function computeStreaks(
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey = todayKey(),
  weekStartsOn: 0 | 1 = 1,
): StreakState {
  const first = earliestDate(habits, index);
  const active = habits.filter((h) => !h.archived);

  // Current streak: walk back from today. Today only counts once it has activity;
  // if today has no activity yet, start from yesterday (streak is "at risk", not broken).
  const todayHasActivity =
    (index.completionsByDate.get(today)?.length ?? 0) > 0;
  const todayDue = dueHabitsOn(active, today, index, weekStartsOn).length;
  let current = 0;
  let cursor = todayHasActivity || todayDue === 0 ? today : addDays(today, -1);
  let lastActiveDate: DateKey | undefined;
  while (cursor >= first) {
    if (isStreakDay(cursor, index, active, weekStartsOn)) {
      // Only count days with due habits or activity — rest days pass through.
      const hadDue =
        dueHabitsOn(active, cursor, index, weekStartsOn).length > 0;
      const hadActivity =
        (index.completionsByDate.get(cursor)?.length ?? 0) > 0;
      if (hadDue || hadActivity || index.shieldedDates.has(cursor)) {
        current++;
        if (!lastActiveDate) lastActiveDate = cursor;
      }
      cursor = addDays(cursor, -1);
    } else break;
  }

  // Longest streak and perfect days across full history.
  let longest = 0;
  let run = 0;
  let perfectDays = 0;
  const perfectWeeks = new Set<DateKey>();
  for (const d of dateRange(first, today)) {
    const summary = summarizeDay(active, d, index, weekStartsOn);
    if (summary.status === 'perfect') {
      perfectDays++;
      perfectWeeks.add(startOfWeek(d, weekStartsOn));
    }
    if (isStreakDay(d, index, active, weekStartsOn)) {
      if (
        summary.due > 0 ||
        summary.completed > 0 ||
        summary.status === 'shielded'
      ) {
        run++;
      }
      longest = Math.max(longest, run);
    } else if (d !== today) {
      run = 0;
    }
  }
  longest = Math.max(longest, current);

  // Weekly streak: consecutive weeks (ending at the current week) with ≥1 perfect day.
  let weekly = 0;
  let wk = startOfWeek(today, weekStartsOn);
  while (perfectWeeks.has(wk)) {
    weekly++;
    wk = addDays(wk, -7);
  }
  if (weekly === 0) {
    // Allow the current (incomplete) week to pass through.
    let w = addDays(startOfWeek(today, weekStartsOn), -7);
    while (perfectWeeks.has(w)) {
      weekly++;
      w = addDays(w, -7);
    }
  }

  return {
    current,
    longest,
    weekly,
    perfectDays,
    todayCounted: todayHasActivity,
    atRisk: !todayHasActivity && todayDue > 0 && current > 0,
    lastActiveDate,
  };
}

/** Consecutive due-days on which a specific habit was completed. */
export function habitStreak(
  habit: Habit,
  index: ActivityIndex,
  today: DateKey = todayKey(),
  weekStartsOn: 0 | 1 = 1,
): { current: number; longest: number } {
  const doneToday = index.completionsByKey.has(completionKey(habit.id, today));
  let current = 0;
  let cursor = doneToday ? today : addDays(today, -1);
  let guard = 0;
  while (cursor >= habit.startDate && guard++ < 3650) {
    const due = isDueOn(habit, cursor, index.completionsByKey, weekStartsOn);
    const done = index.completionsByKey.has(completionKey(habit.id, cursor));
    if (done) current++;
    else if (due && !index.shieldedDates.has(cursor)) break;
    cursor = addDays(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  for (const d of dateRange(habit.startDate, today)) {
    const due = isDueOn(habit, d, index.completionsByKey, weekStartsOn);
    const done = index.completionsByKey.has(completionKey(habit.id, d));
    if (done) run++;
    else if (due && d !== today && !index.shieldedDates.has(d)) run = 0;
    longest = Math.max(longest, run);
  }
  return { current, longest: Math.max(longest, current) };
}

export function nextMilestone(current: number): number | null {
  return STREAK_MILESTONES.find((m) => m > current) ?? null;
}

export function isMilestone(n: number): boolean {
  return (STREAK_MILESTONES as readonly number[]).includes(n);
}
