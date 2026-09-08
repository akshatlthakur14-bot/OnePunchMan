import type {
  AttributeId,
  AttributeSnapshot,
  DateKey,
  Habit,
  HabitCompletion,
} from './types';
import { addDays, lastNDays } from './dates';
import { ATTRIBUTES } from './categories';
import type { ActivityIndex } from './streaks';
import { completionRate } from './score';

/** XP over 30 days that maps to ~85/100. */
const XP_SCALE = 450;

/** Diminishing-returns curve: 0 XP → 0, XP_SCALE → ~85, ∞ → 100. */
export function attributeScoreFromXP(xp: number): number {
  return Math.round(100 * (1 - Math.exp(-(xp / XP_SCALE) * 1.9)));
}

function xpByAttribute(
  habits: readonly Habit[],
  index: ActivityIndex,
  days: readonly DateKey[],
): Map<AttributeId, Map<string, number>> {
  const habitAttr = new Map(habits.map((h) => [h.id, h.attribute]));
  const result = new Map<AttributeId, Map<string, number>>();
  for (const d of days) {
    for (const c of index.completionsByDate.get(d) ?? []) {
      const attr = habitAttr.get(c.habitId);
      if (!attr) continue;
      let m = result.get(attr);
      if (!m) {
        m = new Map();
        result.set(attr, m);
      }
      m.set(c.habitId, (m.get(c.habitId) ?? 0) + c.xp);
    }
  }
  return result;
}

function sum(m: Map<string, number> | undefined): number {
  let s = 0;
  if (m) for (const v of m.values()) s += v;
  return s;
}

/**
 * Attribute scores are computed from the last 30 days of activity, so they
 * reflect who the user *is right now*, not who they were. Consistency blends
 * in the overall completion rate; Discipline rewards harder habits.
 */
export function computeAttributes(
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey,
  currentStreak: number,
  weekStartsOn: 0 | 1 = 1,
): AttributeSnapshot[] {
  const active = habits.filter((h) => !h.archived);
  const now = lastNDays(today, 30);
  const prev = lastNDays(addDays(today, -30), 30);
  const nowXP = xpByAttribute(habits, index, now);
  const prevXP = xpByAttribute(habits, index, prev);
  const rateNow = completionRate(active, now, index, weekStartsOn) ?? 0;
  const ratePrev = completionRate(active, prev, index, weekStartsOn) ?? 0;

  return ATTRIBUTES.map(({ id }) => {
    const contributors = [...(nowXP.get(id)?.entries() ?? [])]
      .map(([habitId, xp]) => ({ habitId, xp }))
      .sort((a, b) => b.xp - a.xp);

    let score = attributeScoreFromXP(sum(nowXP.get(id)));
    let prevScore = attributeScoreFromXP(sum(prevXP.get(id)));

    if (id === 'consistency') {
      score = Math.round(score * 0.4 + rateNow * 100 * 0.6);
      prevScore = Math.round(prevScore * 0.4 + ratePrev * 100 * 0.6);
    }
    if (id === 'discipline') {
      const streakBonus = Math.min(20, Math.round(currentStreak / 2));
      score = Math.min(100, score + streakBonus);
    }

    return { id, score, trend: score - prevScore, contributors };
  });
}

/** Simple XP-per-attribute sums (used by weekly review growth). */
export function attributeXPInRange(
  habits: readonly Habit[],
  completions: readonly HabitCompletion[],
  from: DateKey,
  to: DateKey,
): Record<AttributeId, number> {
  const habitAttr = new Map(habits.map((h) => [h.id, h.attribute]));
  const out = Object.fromEntries(ATTRIBUTES.map((a) => [a.id, 0])) as Record<
    AttributeId,
    number
  >;
  for (const c of completions) {
    if (c.date < from || c.date > to) continue;
    const attr = habitAttr.get(c.habitId);
    if (attr) out[attr] += c.xp;
  }
  return out;
}
