import type {
  DateKey,
  Habit,
  Quest,
  QuestPeriod,
  QuestProgress,
  QuestRule,
} from './types';
import {
  dateRange,
  endOfWeek,
  monthKeyOf,
  startOfMonth,
  startOfWeek,
  weekKeyOf,
  addDays,
  daysInMonth,
} from './dates';
import type { ActivityIndex } from './streaks';
import { dueHabitsOn, summarizeDay } from './streaks';
import { completionKey } from './schedule';
import { completionRate } from './score';

export const QUEST_XP: Record<QuestPeriod, number> = {
  daily: 100,
  weekly: 500,
  monthly: 1500,
};

export function periodKeyFor(
  period: QuestPeriod,
  date: DateKey,
  weekStartsOn: 0 | 1 = 1,
): string {
  switch (period) {
    case 'daily':
      return date;
    case 'weekly':
      return weekKeyOf(date, weekStartsOn);
    case 'monthly':
      return monthKeyOf(date);
  }
}

export function periodRange(
  period: QuestPeriod,
  date: DateKey,
  weekStartsOn: 0 | 1 = 1,
): [DateKey, DateKey] {
  switch (period) {
    case 'daily':
      return [date, date];
    case 'weekly':
      return [startOfWeek(date, weekStartsOn), endOfWeek(date, weekStartsOn)];
    case 'monthly': {
      const start = startOfMonth(date);
      return [start, addDays(start, daysInMonth(date) - 1)];
    }
  }
}

/**
 * Generates the quest set for a period based on the user's current habit load,
 * so quests are always achievable but not trivial.
 */
export function generateQuests(
  habits: readonly Habit[],
  date: DateKey,
  index: ActivityIndex,
  weekStartsOn: 0 | 1 = 1,
): Quest[] {
  const active = habits.filter((h) => !h.archived);
  if (active.length === 0) return [];
  const quests: Quest[] = [];

  // Daily: complete ~80% of due habits (min 1).
  const dueToday = dueHabitsOn(active, date, index, weekStartsOn).length;
  if (dueToday > 0) {
    const count = Math.max(1, Math.ceil(dueToday * 0.8));
    quests.push({
      id: `daily:${date}`,
      period: 'daily',
      periodKey: date,
      title: count === dueToday ? 'Perfect Day' : `Complete ${count} habits`,
      description:
        count === dueToday
          ? 'Complete every habit scheduled for today.'
          : `Finish ${count} of your ${dueToday} habits today.`,
      rule: { kind: 'completeHabits', count },
      reward: { xp: QUEST_XP.daily },
    });
  }

  // Weekly: sessions ≈ 75% of expected weekly load.
  const [ws, we] = periodRange('weekly', date, weekStartsOn);
  let weeklyDue = 0;
  for (const d of dateRange(ws, we)) {
    weeklyDue += dueHabitsOn(active, d, index, weekStartsOn).length;
  }
  const weeklyCount = Math.max(3, Math.round(weeklyDue * 0.75));
  quests.push({
    id: `weekly:${weekKeyOf(date, weekStartsOn)}`,
    period: 'weekly',
    periodKey: weekKeyOf(date, weekStartsOn),
    title: `Complete ${weeklyCount} habit sessions`,
    description: 'Every completed habit this week counts.',
    rule: { kind: 'completeHabits', count: weeklyCount },
    reward: { xp: QUEST_XP.weekly },
  });

  // Monthly: consistency.
  quests.push({
    id: `monthly:${monthKeyOf(date)}`,
    period: 'monthly',
    periodKey: monthKeyOf(date),
    title: 'Maintain 85% consistency',
    description: 'Keep your completion rate at 85% or higher this month.',
    rule: { kind: 'consistency', percent: 85 },
    reward: { xp: QUEST_XP.monthly, badgeId: 'iron-month' },
  });

  return quests;
}

function measure(
  rule: QuestRule,
  habits: readonly Habit[],
  range: [DateKey, DateKey],
  index: ActivityIndex,
  weekStartsOn: 0 | 1,
): { current: number; target: number } {
  const days = dateRange(range[0], range[1]);
  switch (rule.kind) {
    case 'completeHabits': {
      let count = 0;
      for (const d of days)
        count += index.completionsByDate.get(d)?.length ?? 0;
      return { current: count, target: rule.count };
    }
    case 'consistency': {
      const rate = completionRate(habits, days, index, weekStartsOn) ?? 0;
      return { current: Math.round(rate * 100), target: rule.percent };
    }
    case 'perfectDays': {
      let count = 0;
      for (const d of days) {
        if (summarizeDay(habits, d, index, weekStartsOn).status === 'perfect')
          count++;
      }
      return { current: count, target: rule.count };
    }
    case 'categorySessions': {
      const ids = new Set(
        habits.filter((h) => h.categoryId === rule.categoryId).map((h) => h.id),
      );
      let count = 0;
      for (const d of days) {
        for (const c of index.completionsByDate.get(d) ?? []) {
          if (ids.has(c.habitId)) count++;
        }
      }
      return { current: count, target: rule.count };
    }
  }
}

export function questProgress(
  quest: Quest,
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey,
  weekStartsOn: 0 | 1 = 1,
): QuestProgress {
  const active = habits.filter((h) => !h.archived);
  // Use a date inside the quest's period; for past periods the periodKey
  // still resolves because ranges are derived from any date within.
  const anchor = anchorDateFor(quest, today, weekStartsOn);
  const range = periodRange(quest.period, anchor, weekStartsOn);
  // Consistency is measured up to today only (future days aren't due yet) and
  // can only be *completed* once most of the period has elapsed, so a perfect
  // first day doesn't claim a month-long quest.
  let eligible = true;
  if (quest.rule.kind === 'consistency') {
    const periodEnd = range[1];
    if (periodEnd > today) {
      range[1] = today;
      const total = dateRange(range[0], periodEnd).length;
      const elapsed = dateRange(range[0], today).length;
      eligible = elapsed / total >= CONSISTENCY_MIN_ELAPSED;
    }
  }
  const { current, target } = measure(
    quest.rule,
    active,
    range,
    index,
    weekStartsOn,
  );
  const progress = target === 0 ? 0 : Math.min(1, current / target);
  return {
    quest,
    current,
    target,
    progress,
    complete: eligible && current >= target,
  };
}

/** Fraction of a consistency quest's period that must elapse before it can complete. */
export const CONSISTENCY_MIN_ELAPSED = 0.7;

function anchorDateFor(
  quest: Quest,
  today: DateKey,
  weekStartsOn: 0 | 1,
): DateKey {
  if (quest.period === 'daily') return quest.periodKey;
  if (quest.period === 'monthly') return `${quest.periodKey}-01`;
  // weekly: find the date whose week key matches, searching back from today.
  let d = today;
  for (let i = 0; i < 400; i++) {
    if (weekKeyOf(d, weekStartsOn) === quest.periodKey) return d;
    d = addDays(d, -7);
  }
  return today;
}

/** Whether a quest's period has ended relative to `today`. */
export function isQuestExpired(
  quest: Quest,
  today: DateKey,
  weekStartsOn: 0 | 1 = 1,
): boolean {
  return periodKeyFor(quest.period, today, weekStartsOn) !== quest.periodKey;
}

export function isPerfectDayDue(
  habits: readonly Habit[],
  date: DateKey,
  index: ActivityIndex,
  weekStartsOn: 0 | 1 = 1,
): { due: number; completed: number; remaining: number } {
  const due = dueHabitsOn(
    habits.filter((h) => !h.archived),
    date,
    index,
    weekStartsOn,
  );
  const completed = due.filter((h) =>
    index.completionsByKey.has(completionKey(h.id, date)),
  ).length;
  return { due: due.length, completed, remaining: due.length - completed };
}
