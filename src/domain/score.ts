import type { DailyScore, DateKey, Habit } from './types';
import { lastNDays } from './dates';
import type { ActivityIndex } from './streaks';
import { dueHabitsOn } from './streaks';
import { completionKey } from './schedule';
import { xpForHabit, DEFAULT_XP_TABLE } from './xp';

/** Weights of the daily score components (sum = 100). */
export const SCORE_WEIGHTS = {
  completion: 60,
  difficulty: 15,
  consistency: 15,
  streak: 10,
} as const;

export function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

/** Completion rate of due habits over the given days (0..1). Returns null when nothing was due. */
export function completionRate(
  habits: readonly Habit[],
  days: readonly DateKey[],
  index: ActivityIndex,
  weekStartsOn: 0 | 1 = 1,
): number | null {
  let due = 0;
  let done = 0;
  for (const d of days) {
    for (const h of dueHabitsOn(habits, d, index, weekStartsOn)) {
      due++;
      if (index.completionsByKey.has(completionKey(h.id, d))) done++;
    }
  }
  return due === 0 ? null : done / due;
}

export function computeDailyScore(
  habits: readonly Habit[],
  date: DateKey,
  index: ActivityIndex,
  currentStreak: number,
  weekStartsOn: 0 | 1 = 1,
  xpTable = DEFAULT_XP_TABLE,
): DailyScore {
  const active = habits.filter((h) => !h.archived);
  const due = dueHabitsOn(active, date, index, weekStartsOn);
  const completed = due.filter((h) =>
    index.completionsByKey.has(completionKey(h.id, date)),
  );
  const xp = (index.completionsByDate.get(date) ?? []).reduce(
    (s, c) => s + c.xp,
    0,
  );

  if (due.length === 0) {
    return {
      date,
      score: null,
      completed: 0,
      due: 0,
      xp,
      breakdown: { completion: 0, consistency: 0, difficulty: 0, streak: 0 },
    };
  }

  const completionPart = completed.length / due.length;
  const dueXP = due.reduce((s, h) => s + xpForHabit(h, xpTable), 0);
  const doneXP = completed.reduce((s, h) => s + xpForHabit(h, xpTable), 0);
  const difficultyPart = dueXP === 0 ? 0 : doneXP / dueXP;
  const weekRate = completionRate(
    active,
    lastNDays(date, 7),
    index,
    weekStartsOn,
  );
  const consistencyPart = weekRate ?? completionPart;
  const streakPart = clamp01(currentStreak / 30);

  const breakdown = {
    completion: Math.round(completionPart * SCORE_WEIGHTS.completion),
    difficulty: Math.round(difficultyPart * SCORE_WEIGHTS.difficulty),
    consistency: Math.round(consistencyPart * SCORE_WEIGHTS.consistency),
    streak: Math.round(streakPart * SCORE_WEIGHTS.streak),
  };
  const score = Math.min(
    100,
    breakdown.completion +
      breakdown.difficulty +
      breakdown.consistency +
      breakdown.streak,
  );

  return {
    date,
    score,
    completed: completed.length,
    due: due.length,
    xp,
    breakdown,
  };
}
