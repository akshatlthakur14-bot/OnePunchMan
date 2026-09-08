import type { Habit, HabitCompletion } from '../types';
import { addDays } from '../dates';
import { buildActivityIndex } from '../streaks';

export const TODAY = '2026-09-08'; // a Tuesday

export function habit(overrides: Partial<Habit> & { id: string }): Habit {
  return {
    name: overrides.id,
    icon: 'Flame',
    categoryId: 'fitness',
    accent: 'ember',
    difficulty: 'medium',
    type: 'binary',
    frequency: { kind: 'daily' },
    timeOfDay: 'anytime',
    startDate: addDays(TODAY, -60),
    attribute: 'fitness',
    archived: false,
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
    order: 0,
    ...overrides,
  };
}

let counter = 0;
export function completion(
  habitId: string,
  date: string,
  xp = 20,
  hour = 8,
  value?: number,
): HabitCompletion {
  return {
    id: `c${counter++}`,
    habitId,
    date,
    completedAt: `${date}T${String(hour).padStart(2, '0')}:00:00`,
    xp,
    value,
  };
}

/** Completions for `habitId` on each of the last `n` days ending at `end`. */
export function streakOf(habitId: string, end: string, n: number, xp = 20) {
  const out: HabitCompletion[] = [];
  for (let i = 0; i < n; i++)
    out.push(completion(habitId, addDays(end, -i), xp));
  return out;
}

export function index(completions: HabitCompletion[], shields: string[] = []) {
  return buildActivityIndex(
    completions,
    shields.map((date) => ({ date, usedAt: `${date}T23:00:00` })),
  );
}
