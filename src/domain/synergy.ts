import type { DateKey, Habit, Synergy } from './types';
import { lastNDays } from './dates';
import type { ActivityIndex } from './streaks';
import { completionKey, isDueOn } from './schedule';

const MIN_SAMPLES = 8;
const MIN_LIFT = 10;

/**
 * Rules/statistics-based synergy: for each ordered pair (A → B), compare the
 * completion rate of B on days A was done vs. days A was not done. Only days
 * on which both habits were due are considered.
 */
export function computeSynergies(
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey,
  windowDays = 60,
  weekStartsOn: 0 | 1 = 1,
): Synergy[] {
  const active = habits.filter((h) => !h.archived);
  const days = lastNDays(today, windowDays);
  const out: Synergy[] = [];

  for (const a of active) {
    for (const b of active) {
      if (a.id === b.id) continue;
      let withA = 0;
      let withADone = 0;
      let withoutA = 0;
      let withoutADone = 0;
      for (const d of days) {
        if (
          !isDueOn(a, d, index.completionsByKey, weekStartsOn) ||
          !isDueOn(b, d, index.completionsByKey, weekStartsOn)
        ) {
          continue;
        }
        const aDone = index.completionsByKey.has(completionKey(a.id, d));
        const bDone = index.completionsByKey.has(completionKey(b.id, d));
        if (aDone) {
          withA++;
          if (bDone) withADone++;
        } else {
          withoutA++;
          if (bDone) withoutADone++;
        }
      }
      if (withA < MIN_SAMPLES / 2 || withoutA < MIN_SAMPLES / 2) continue;
      const lift = Math.round(
        (withADone / withA - withoutADone / withoutA) * 100,
      );
      if (lift >= MIN_LIFT) {
        out.push({
          fromHabitId: a.id,
          toHabitId: b.id,
          lift,
          samples: withA + withoutA,
        });
      }
    }
  }

  return out.sort((x, y) => y.lift - x.lift);
}
