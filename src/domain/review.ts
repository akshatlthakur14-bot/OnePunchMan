import type {
  BossResult,
  DateKey,
  Habit,
  HabitCompletion,
  WeeklyReview,
} from './types';
import {
  addDays,
  dateRange,
  endOfWeek,
  nowISO,
  startOfWeek,
  weekKeyOf,
} from './dates';
import type { ActivityIndex } from './streaks';
import { computeStreaks, summarizeDay } from './streaks';
import { computeMomentum } from './momentum';
import { attributeXPInRange } from './attributes';
import { bestAndWeakest, habitPerformance } from './analytics';
import { ATTRIBUTES } from './categories';

/**
 * Generates the review for the week containing `anyDayInWeek`.
 * Pure: pass the boss result if it has been resolved.
 */
export function generateWeeklyReview(
  habits: readonly Habit[],
  completions: readonly HabitCompletion[],
  index: ActivityIndex,
  anyDayInWeek: DateKey,
  boss: BossResult | undefined,
  weekStartsOn: 0 | 1 = 1,
): WeeklyReview {
  const start = startOfWeek(anyDayInWeek, weekStartsOn);
  const end = endOfWeek(anyDayInWeek, weekStartsOn);
  const days = dateRange(start, end);
  const active = habits.filter(
    (h) => !h.archived || h.updatedAt.slice(0, 10) >= start,
  );
  const habitName = (id?: string) => habits.find((h) => h.id === id)?.name;

  let due = 0;
  let done = 0;
  let xp = 0;
  let sessions = 0;
  let perfect = 0;
  for (const d of days) {
    const s = summarizeDay(active, d, index, weekStartsOn);
    due += s.due;
    done += s.completed;
    xp += s.xp;
    sessions += index.completionsByDate.get(d)?.length ?? 0;
    if (s.status === 'perfect') perfect++;
  }
  const completionRate = due === 0 ? 0 : done / due;
  const perf = habitPerformance(active, index, days, weekStartsOn);
  const { best, weakest } = bestAndWeakest(perf);
  const streak = computeStreaks(habits, index, end, weekStartsOn);
  const momentum = computeMomentum(habits, index, end, weekStartsOn);

  const thisAttr = attributeXPInRange(habits, completions, start, end);
  const prevAttr = attributeXPInRange(
    habits,
    completions,
    addDays(start, -7),
    addDays(end, -7),
  );
  const attributeGrowth = ATTRIBUTES.map((a) => ({
    id: a.id,
    delta: thisAttr[a.id] - prevAttr[a.id],
  }))
    .filter((g) => g.delta !== 0)
    .sort((x, y) => y.delta - x.delta);

  const score = Math.round(
    completionRate * 70 +
      Math.min(1, perfect / 7) * 20 +
      Math.min(1, streak.current / 30) * 10,
  );

  let insight: string;
  if (due === 0) {
    insight = 'No habits were scheduled this week. Your forge was quiet.';
  } else if (completionRate >= 0.9) {
    insight = `An exceptional week: ${Math.round(completionRate * 100)}% completion with ${perfect} perfect day${perfect === 1 ? '' : 's'}.`;
  } else if (completionRate >= 0.7) {
    insight =
      `A solid week at ${Math.round(completionRate * 100)}% completion. ${
        weakest && habitName(weakest.habitId)
          ? `"${habitName(weakest.habitId)}" was the habit most often missed.`
          : ''
      }`.trim();
  } else if (completionRate >= 0.4) {
    insight =
      `A mixed week at ${Math.round(completionRate * 100)}% completion. ${
        best && habitName(best.habitId)
          ? `"${habitName(best.habitId)}" held firm while others slipped.`
          : ''
      }`.trim();
  } else {
    insight = `A hard week at ${Math.round(completionRate * 100)}% completion. That is data, not a verdict.`;
  }

  let recommendation: string;
  if (due === 0) {
    recommendation = 'Schedule at least one daily habit for next week.';
  } else if (weakest && weakest.rate < 0.5 && habitName(weakest.habitId)) {
    recommendation = `Make "${habitName(weakest.habitId)}" smaller next week — halve the target, keep the schedule.`;
  } else if (completionRate >= 0.9 && active.length < 8) {
    recommendation =
      'You have capacity. Add one habit in your weakest attribute.';
  } else if (momentum.label === 'declining') {
    recommendation =
      'Protect your two most important habits and let the rest be optional for three days.';
  } else {
    recommendation = 'Keep the same plan. Consistency compounds.';
  }

  return {
    weekKey: weekKeyOf(anyDayInWeek, weekStartsOn),
    score,
    xpEarned: xp,
    habitsCompleted: sessions,
    completionRate,
    bestHabitId: best?.habitId,
    weakestHabitId: weakest?.habitId,
    longestStreak: streak.longest,
    boss,
    attributeGrowth,
    momentum,
    insight,
    recommendation,
    generatedAt: nowISO(),
  };
}
