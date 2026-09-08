import type { DateKey, Habit, ShieldState } from './types';
import { addDays } from './dates';
import type { ActivityIndex } from './streaks';
import { dueHabitsOn } from './streaks';

export const SHIELD_MAX = 3;
/** Streak days required to earn one shield. */
export const SHIELD_EARN_EVERY = 7;

export const DEFAULT_SHIELDS: ShieldState = {
  available: 1,
  max: SHIELD_MAX,
  used: [],
  earnedFromStreakDays: 0,
};

/**
 * Finds the most recent "broken" day: a day before today with habits due,
 * no completions and no shield. Only looks back a few days so that a
 * recovery is still meaningful.
 */
export function findRecoverableDay(
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey,
  weekStartsOn: 0 | 1 = 1,
  lookback = 3,
): DateKey | null {
  const active = habits.filter((h) => !h.archived);
  for (let i = 1; i <= lookback; i++) {
    const d = addDays(today, -i);
    const due = dueHabitsOn(active, d, index, weekStartsOn).length;
    const done = index.completionsByDate.get(d)?.length ?? 0;
    if (index.shieldedDates.has(d)) continue;
    if (due > 0 && done === 0) return d;
    if (done > 0) return null; // streak intact past this point
  }
  return null;
}

/**
 * Recovery mode: when completion over the last 7 days is under 40%,
 * propose a realistic comeback plan of the 2–3 easiest, most reliable habits.
 */
export function recoveryPlan(
  habits: readonly Habit[],
  performance: ReadonlyArray<{ habitId: string; rate: number; due: number }>,
): Habit[] {
  const active = habits.filter((h) => !h.archived);
  const byRate = new Map(performance.map((p) => [p.habitId, p.rate]));
  const difficultyRank = { easy: 0, medium: 1, hard: 2, epic: 3 } as const;
  return [...active]
    .sort((a, b) => {
      const ra = byRate.get(a.id) ?? 0;
      const rb = byRate.get(b.id) ?? 0;
      if (rb !== ra) return rb - ra;
      return difficultyRank[a.difficulty] - difficultyRank[b.difficulty];
    })
    .slice(0, 3);
}
