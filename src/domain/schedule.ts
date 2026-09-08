import type { DateKey, Frequency, Habit, HabitCompletion } from './types';
import { dayOfWeek, startOfWeek, endOfWeek, dateRange } from './dates';

/**
 * Whether a habit is scheduled ("due") on a given day, ignoring
 * per-week quotas. `perWeek` habits are considered due every day until the
 * quota for that week is met — see `isDueOn`.
 */
export function matchesSchedule(frequency: Frequency, date: DateKey): boolean {
  const dow = dayOfWeek(date);
  switch (frequency.kind) {
    case 'daily':
      return true;
    case 'weekdays':
      return dow >= 1 && dow <= 5;
    case 'weekends':
      return dow === 0 || dow === 6;
    case 'days':
      return frequency.days.includes(dow);
    case 'perWeek':
      return true;
  }
}

export function isActiveOn(habit: Habit, date: DateKey): boolean {
  if (habit.archived) return false;
  if (date < habit.startDate) return false;
  if (habit.endDate && date > habit.endDate) return false;
  return true;
}

/**
 * True when a habit counts as "due" on `date`.
 *
 * For `perWeek` habits, a day is due while the weekly quota has not yet been
 * met by completions on *other* days of the week. A day on which the habit was
 * completed is always due (so the completion counts).
 */
export function isDueOn(
  habit: Habit,
  date: DateKey,
  completionsByKey: ReadonlyMap<string, HabitCompletion>,
  weekStartsOn: 0 | 1 = 1,
): boolean {
  if (!isActiveOn(habit, date)) return false;
  if (habit.frequency.kind !== 'perWeek') {
    return matchesSchedule(habit.frequency, date);
  }
  if (completionsByKey.has(completionKey(habit.id, date))) return true;
  const start = startOfWeek(date, weekStartsOn);
  const end = endOfWeek(date, weekStartsOn);
  let done = 0;
  for (const d of dateRange(start, end)) {
    if (d !== date && completionsByKey.has(completionKey(habit.id, d))) done++;
  }
  return done < habit.frequency.times;
}

/** Number of due days for a habit within an inclusive range (non-perWeek). */
export function expectedSessions(
  habit: Habit,
  from: DateKey,
  to: DateKey,
  weekStartsOn: 0 | 1 = 1,
): number {
  const days = dateRange(from, to).filter((d) => isActiveOn(habit, d));
  if (habit.frequency.kind === 'perWeek') {
    // Approximate: quota per week × weeks in range.
    const weeks = new Set(days.map((d) => startOfWeek(d, weekStartsOn)));
    const quota = habit.frequency.times;
    let total = 0;
    for (const w of weeks) {
      const inRange = days.filter((d) => startOfWeek(d, weekStartsOn) === w);
      total += Math.min(quota, inRange.length);
    }
    return total;
  }
  return days.filter((d) => matchesSchedule(habit.frequency, d)).length;
}

export function completionKey(habitId: string, date: DateKey): string {
  return `${habitId}:${date}`;
}

export function describeFrequency(frequency: Frequency): string {
  switch (frequency.kind) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Weekdays';
    case 'weekends':
      return 'Weekends';
    case 'perWeek':
      return `${frequency.times}× per week`;
    case 'days': {
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      if (frequency.days.length === 7) return 'Every day';
      return [...frequency.days]
        .sort((a, b) => a - b)
        .map((d) => names[d])
        .join(' · ');
    }
  }
}
