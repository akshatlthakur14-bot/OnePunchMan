import type { DateKey, Habit, Momentum } from './types';
import { addDays, lastNDays } from './dates';
import type { ActivityIndex } from './streaks';
import { completionRate } from './score';

const STABLE_THRESHOLD = 5; // percentage points

export function computeMomentum(
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey,
  weekStartsOn: 0 | 1 = 1,
): Momentum {
  const active = habits.filter((h) => !h.archived);
  const thisWeek = lastNDays(today, 7);
  const lastWeek = lastNDays(addDays(today, -7), 7);
  const thisRate = completionRate(active, thisWeek, index, weekStartsOn);
  const lastRate = completionRate(active, lastWeek, index, weekStartsOn);

  if (thisRate === null) {
    return {
      delta: 0,
      label: 'stable',
      thisWeekRate: 0,
      lastWeekRate: lastRate ?? 0,
      explanation: 'Complete a few habits to start building momentum.',
    };
  }
  if (lastRate === null) {
    return {
      delta: 0,
      label: thisRate >= 0.6 ? 'improving' : 'stable',
      thisWeekRate: thisRate,
      lastWeekRate: 0,
      explanation: `You've completed ${Math.round(thisRate * 100)}% of your habits this week. Keep going to establish a baseline.`,
    };
  }

  const delta = Math.round((thisRate - lastRate) * 100);
  let label: Momentum['label'] = 'stable';
  if (delta >= STABLE_THRESHOLD) label = 'improving';
  else if (delta <= -STABLE_THRESHOLD) label = 'declining';

  const abs = Math.abs(delta);
  let explanation: string;
  if (label === 'improving') {
    explanation = `You completed ${abs}% more of your habits this week than last week.`;
  } else if (label === 'declining') {
    explanation = `You completed ${abs}% fewer of your habits this week than last week. One strong day turns this around.`;
  } else {
    explanation = `Your completion rate is holding steady at ${Math.round(thisRate * 100)}%.`;
  }

  return {
    delta,
    label,
    thisWeekRate: thisRate,
    lastWeekRate: lastRate,
    explanation,
  };
}
