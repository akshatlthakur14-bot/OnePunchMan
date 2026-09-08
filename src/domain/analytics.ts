import type { DateKey, Habit, HabitCompletion } from './types';
import { addDays, dateRange, hourOf, lastNDays, startOfWeek } from './dates';
import type { ActivityIndex } from './streaks';
import { summarizeDay } from './streaks';
import { completionKey, isDueOn } from './schedule';

export interface HabitPerformance {
  habitId: string;
  due: number;
  done: number;
  rate: number; // 0..1
  xp: number;
}

export function habitPerformance(
  habits: readonly Habit[],
  index: ActivityIndex,
  days: readonly DateKey[],
  weekStartsOn: 0 | 1 = 1,
): HabitPerformance[] {
  return habits
    .filter((h) => !h.archived)
    .map((h) => {
      let due = 0;
      let done = 0;
      let xp = 0;
      for (const d of days) {
        if (d < h.startDate) continue;
        if (isDueOn(h, d, index.completionsByKey, weekStartsOn)) {
          due++;
          const c = index.completionsByKey.get(completionKey(h.id, d));
          if (c) {
            done++;
            xp += c.xp;
          }
        }
      }
      return { habitId: h.id, due, done, rate: due === 0 ? 0 : done / due, xp };
    })
    .filter((p) => p.due > 0);
}

export function bestAndWeakest(perf: readonly HabitPerformance[]) {
  if (perf.length === 0) return { best: undefined, weakest: undefined };
  const eligible = perf.filter((p) => p.due >= 3);
  const pool = eligible.length > 0 ? eligible : perf;
  const sorted = [...pool].sort((a, b) => b.rate - a.rate || b.done - a.done);
  return { best: sorted[0], weakest: sorted[sorted.length - 1] };
}

export interface TrendPoint {
  date: DateKey;
  label: string;
  completion: number | null; // percentage
  xp: number;
}

export function completionTrend(
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey,
  days: number,
  weekStartsOn: 0 | 1 = 1,
): TrendPoint[] {
  return lastNDays(today, days).map((d) => {
    const s = summarizeDay(habits, d, index, weekStartsOn);
    return {
      date: d,
      label: d.slice(5),
      completion: s.due === 0 ? null : Math.round((s.completed / s.due) * 100),
      xp: s.xp,
    };
  });
}

export interface WeeklyPoint {
  weekStart: DateKey;
  label: string;
  completion: number;
  xp: number;
  sessions: number;
}

export function weeklySeries(
  habits: readonly Habit[],
  index: ActivityIndex,
  today: DateKey,
  weeks: number,
  weekStartsOn: 0 | 1 = 1,
): WeeklyPoint[] {
  const out: WeeklyPoint[] = [];
  let start = startOfWeek(today, weekStartsOn);
  for (let i = 0; i < weeks; i++) {
    const end = addDays(start, 6);
    let due = 0;
    let done = 0;
    let xp = 0;
    let sessions = 0;
    for (const d of dateRange(start, end)) {
      if (d > today) break;
      const s = summarizeDay(habits, d, index, weekStartsOn);
      due += s.due;
      done += s.completed;
      xp += s.xp;
      sessions += index.completionsByDate.get(d)?.length ?? 0;
    }
    out.unshift({
      weekStart: start,
      label: start.slice(5),
      completion: due === 0 ? 0 : Math.round((done / due) * 100),
      xp,
      sessions,
    });
    start = addDays(start, -7);
  }
  return out;
}

export interface CategoryPoint {
  categoryId: string;
  rate: number;
  sessions: number;
  xp: number;
}

export function categoryPerformance(
  habits: readonly Habit[],
  perf: readonly HabitPerformance[],
): CategoryPoint[] {
  const byHabit = new Map(habits.map((h) => [h.id, h]));
  const acc = new Map<string, { due: number; done: number; xp: number }>();
  for (const p of perf) {
    const h = byHabit.get(p.habitId);
    if (!h) continue;
    const cur = acc.get(h.categoryId) ?? { due: 0, done: 0, xp: 0 };
    cur.due += p.due;
    cur.done += p.done;
    cur.xp += p.xp;
    acc.set(h.categoryId, cur);
  }
  return [...acc.entries()]
    .map(([categoryId, v]) => ({
      categoryId,
      rate: v.due === 0 ? 0 : v.done / v.due,
      sessions: v.done,
      xp: v.xp,
    }))
    .sort((a, b) => b.sessions - a.sessions);
}

/** Completion rate by hour bucket (morning / afternoon / evening / night). */
export function timeOfDayProfile(completions: readonly HabitCompletion[]) {
  const buckets = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  for (const c of completions) {
    const h = hourOf(c.completedAt);
    if (h >= 5 && h < 12) buckets.morning++;
    else if (h >= 12 && h < 17) buckets.afternoon++;
    else if (h >= 17 && h < 22) buckets.evening++;
    else buckets.night++;
  }
  return buckets;
}

/** Completion rate by weekday (0..6), over the given days. */
export function weekdayProfile(
  habits: readonly Habit[],
  index: ActivityIndex,
  days: readonly DateKey[],
  weekStartsOn: 0 | 1 = 1,
): Array<{ dow: number; rate: number; samples: number }> {
  const acc = Array.from({ length: 7 }, () => ({ due: 0, done: 0 }));
  for (const d of days) {
    const s = summarizeDay(habits, d, index, weekStartsOn);
    const dow = new Date(d + 'T00:00:00').getDay();
    acc[dow]!.due += s.due;
    acc[dow]!.done += s.completed;
  }
  return acc.map((a, dow) => ({
    dow,
    rate: a.due === 0 ? 0 : a.done / a.due,
    samples: a.due,
  }));
}

export interface HistoryStats {
  completionRate: number;
  perfectDays: number;
  missedDays: number;
  totalSessions: number;
  totalXP: number;
}

export function historyStats(
  habits: readonly Habit[],
  index: ActivityIndex,
  days: readonly DateKey[],
  weekStartsOn: 0 | 1 = 1,
): HistoryStats {
  let due = 0;
  let done = 0;
  let perfectDays = 0;
  let missedDays = 0;
  let totalSessions = 0;
  let totalXP = 0;
  for (const d of days) {
    const s = summarizeDay(habits, d, index, weekStartsOn);
    due += s.due;
    done += s.completed;
    if (s.status === 'perfect') perfectDays++;
    if (s.status === 'missed') missedDays++;
    totalSessions += index.completionsByDate.get(d)?.length ?? 0;
    totalXP += s.xp;
  }
  return {
    completionRate: due === 0 ? 0 : done / due,
    perfectDays,
    missedDays,
    totalSessions,
    totalXP,
  };
}
