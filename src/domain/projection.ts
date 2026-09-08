import type { DateKey, Habit, Projection } from './types';
import { addDays, lastNDays } from './dates';
import type { ActivityIndex } from './streaks';
import { completionKey, expectedSessions, isDueOn } from './schedule';

/**
 * "Future self" projection. Uses the last 30 days of behaviour: the
 * observed completion rate × the scheduled sessions in the horizon. New
 * habits (< 7 days of history) assume a conservative 70% rate.
 */
export function projectHabit(
  habit: Habit,
  index: ActivityIndex,
  today: DateKey,
  horizonDays: 30 | 365,
  weekStartsOn: 0 | 1 = 1,
): Projection {
  const history = lastNDays(today, 30).filter((d) => d >= habit.startDate);
  let due = 0;
  let done = 0;
  let totalValue = 0;
  for (const d of history) {
    if (isDueOn(habit, d, index.completionsByKey, weekStartsOn)) {
      due++;
      const c = index.completionsByKey.get(completionKey(habit.id, d));
      if (c) {
        done++;
        totalValue += c.value ?? habit.target ?? 0;
      }
    }
  }
  const rate = history.length < 7 || due === 0 ? 0.7 : done / due;
  const avgValue = done > 0 ? totalValue / done : (habit.target ?? 0);

  const from = addDays(today, 1);
  const to = addDays(today, horizonDays);
  const scheduled = expectedSessions(habit, from, to, weekStartsOn);
  const sessions = Math.round(scheduled * rate);

  const projection: Projection = { habitId: habit.id, horizonDays, sessions };
  if (habit.type === 'quantity' || habit.type === 'duration') {
    projection.amount = Math.round(sessions * avgValue);
    projection.unit = habit.type === 'duration' ? 'min' : habit.unit;
  }
  return projection;
}

export function projectAll(
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey,
  horizonDays: 30 | 365,
  weekStartsOn: 0 | 1 = 1,
): Projection[] {
  return habits
    .filter((h) => !h.archived)
    .map((h) => projectHabit(h, index, today, horizonDays, weekStartsOn))
    .filter((p) => p.sessions > 0);
}
