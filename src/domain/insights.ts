import type {
  AIInsight,
  DateKey,
  Habit,
  HabitCompletion,
  Momentum,
  StreakState,
  Synergy,
} from './types';
import { addDays, lastNDays, nowISO } from './dates';
import type { ActivityIndex } from './streaks';
import { dueHabitsOn, habitStreak, nextMilestone } from './streaks';
import { completionKey } from './schedule';
import {
  bestAndWeakest,
  habitPerformance,
  timeOfDayProfile,
  weekdayProfile,
} from './analytics';

export interface InsightContext {
  habits: readonly Habit[];
  completions: readonly HabitCompletion[];
  index: ActivityIndex;
  streak: StreakState;
  momentum: Momentum;
  synergies: readonly Synergy[];
  today: DateKey;
  hour: number;
  weekStartsOn: 0 | 1;
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * FORGE AI (Phase 4 — rule-based). Each rule inspects behaviour and yields a
 * structured insight card. Rules are deterministic and explainable; a hosted
 * model can later augment (not replace) these with richer language.
 */
export function generateInsights(ctx: InsightContext): AIInsight[] {
  const out: AIInsight[] = [];
  const at = nowISO();
  const active = ctx.habits.filter((h) => !h.archived);
  const habitName = (id: string) =>
    active.find((h) => h.id === id)?.name ?? 'a habit';
  const push = (i: Omit<AIInsight, 'generatedAt'>) =>
    out.push({ ...i, generatedAt: at });

  if (active.length === 0) {
    push({
      id: 'no-habits',
      kind: 'recommendation',
      title: 'Start with one habit',
      body: 'FORGE learns from what you do. Add a single, achievable daily habit and complete it three days in a row.',
      action: { label: 'Create a habit', to: '/today?new=1' },
      priority: 1,
    });
    return out;
  }

  // Streak at risk.
  if (ctx.streak.atRisk && ctx.hour >= 17) {
    const due = dueHabitsOn(active, ctx.today, ctx.index, ctx.weekStartsOn);
    const remaining = due.filter(
      (h) => !ctx.index.completionsByKey.has(completionKey(h.id, ctx.today)),
    );
    const easiest = [...remaining].sort((a, b) =>
      a.difficulty.localeCompare(b.difficulty),
    )[0];
    push({
      id: 'streak-risk',
      kind: 'warning',
      title: `Your ${ctx.streak.current}-day streak is at risk`,
      body: easiest
        ? `Nothing is logged yet today. "${easiest.name}" is the quickest win to keep the streak alive.`
        : 'Nothing is logged yet today. One completed habit keeps the streak alive.',
      action: { label: 'Go to Today', to: '/today' },
      priority: 0.98,
    });
  }

  // One away from a perfect day.
  {
    const due = dueHabitsOn(active, ctx.today, ctx.index, ctx.weekStartsOn);
    const done = due.filter((h) =>
      ctx.index.completionsByKey.has(completionKey(h.id, ctx.today)),
    );
    if (due.length >= 2 && due.length - done.length === 1) {
      const last = due.find((h) => !done.includes(h))!;
      push({
        id: 'one-away',
        kind: 'celebration',
        title: 'One habit away from a Perfect Day',
        body: `Complete "${last.name}" to close out the day perfectly.`,
        action: { label: 'Finish it', to: '/today' },
        priority: 0.9,
      });
    }
  }

  // Time-of-day pattern.
  const recent = ctx.completions.filter(
    (c) => c.date >= addDays(ctx.today, -30),
  );
  if (recent.length >= 12) {
    const p = timeOfDayProfile(recent);
    const total = p.morning + p.afternoon + p.evening + p.night;
    const morningShare = Math.round((p.morning / total) * 100);
    const lateShare = Math.round(((p.evening + p.night) / total) * 100);
    if (morningShare >= 55) {
      push({
        id: 'morning-person',
        kind: 'insight',
        title: 'You are a morning forger',
        body: `${morningShare}% of your completions happen before noon. Habits scheduled for the evening are the ones most likely to slip.`,
        priority: 0.6,
      });
    } else if (lateShare >= 60) {
      push({
        id: 'evening-person',
        kind: 'insight',
        title: 'Your forge burns late',
        body: `${lateShare}% of your completions happen after 5 PM. Protect that window from distractions.`,
        priority: 0.55,
      });
    }
  }

  // Weakest habit recommendation.
  const perf = habitPerformance(
    active,
    ctx.index,
    lastNDays(ctx.today, 21),
    ctx.weekStartsOn,
  );
  const { best, weakest } = bestAndWeakest(perf);
  if (weakest && weakest.due >= 5 && weakest.rate < 0.5) {
    const h = active.find((x) => x.id === weakest.habitId);
    const isHardish = h && (h.difficulty === 'hard' || h.difficulty === 'epic');
    const evening = h && h.timeOfDay === 'evening';
    let body: string;
    if (evening) {
      body = `You complete "${h.name}" only ${Math.round(weakest.rate * 100)}% of the time. Evening habits fail most often — try moving it to the morning.`;
    } else if (isHardish) {
      body = `"${h.name}" lands ${Math.round(weakest.rate * 100)}% of the time. Shrink the target for two weeks, then scale back up.`;
    } else {
      body = `"${habitName(weakest.habitId)}" lands ${Math.round(weakest.rate * 100)}% of the time. Pair it with "${habitName(best?.habitId ?? '')}", your most reliable habit.`;
    }
    push({
      id: `weakest:${weakest.habitId}`,
      kind: 'recommendation',
      title: 'Fix your weakest link',
      body,
      action: { label: 'Edit habit', to: `/today?edit=${weakest.habitId}` },
      priority: 0.75,
    });
  }

  // Best day of week.
  const wd = weekdayProfile(
    active,
    ctx.index,
    lastNDays(ctx.today, 42),
    ctx.weekStartsOn,
  ).filter((d) => d.samples >= 6);
  if (wd.length >= 4) {
    const sorted = [...wd].sort((a, b) => b.rate - a.rate);
    const top = sorted[0]!;
    const bottom = sorted[sorted.length - 1]!;
    if (top.rate - bottom.rate >= 0.25) {
      push({
        id: 'weekday-gap',
        kind: 'insight',
        title: `${WEEKDAYS[bottom.dow]}s are your hardest day`,
        body: `You complete ${Math.round(top.rate * 100)}% on ${WEEKDAYS[top.dow]}s but only ${Math.round(bottom.rate * 100)}% on ${WEEKDAYS[bottom.dow]}s. Lighten ${WEEKDAYS[bottom.dow]}'s schedule or plan it the night before.`,
        priority: 0.5,
      });
    }
  }

  // Overload.
  const dueCount = dueHabitsOn(
    active,
    ctx.today,
    ctx.index,
    ctx.weekStartsOn,
  ).length;
  if (dueCount >= 8 && ctx.momentum.thisWeekRate < 0.55) {
    push({
      id: 'overload',
      kind: 'warning',
      title: 'Your habit load may be too heavy',
      body: `${dueCount} habits are due today and you are completing ${Math.round(ctx.momentum.thisWeekRate * 100)}% this week. Archive or pause two habits; consistency beats volume.`,
      action: { label: 'Review habits', to: '/today' },
      priority: 0.7,
    });
  }

  // Synergy.
  const top = ctx.synergies[0];
  if (top) {
    push({
      id: `synergy:${top.fromHabitId}:${top.toHabitId}`,
      kind: 'insight',
      title: 'Habit synergy detected',
      body: `On days you complete "${habitName(top.fromHabitId)}", you are ${top.lift}% more likely to complete "${habitName(top.toHabitId)}". Schedule them together.`,
      priority: 0.45,
    });
  }

  // Milestone approaching.
  const next = nextMilestone(ctx.streak.current);
  if (next && next - ctx.streak.current <= 3 && ctx.streak.current > 0) {
    push({
      id: `milestone:${next}`,
      kind: 'celebration',
      title: `${next - ctx.streak.current} day${next - ctx.streak.current === 1 ? '' : 's'} to a ${next}-day streak`,
      body: 'Milestone rewards unlock XP and a Forge Shield. Keep the fire burning.',
      priority: 0.65,
    });
  }

  // Momentum.
  if (ctx.momentum.label === 'declining') {
    push({
      id: 'momentum-down',
      kind: 'warning',
      title: 'Momentum is slipping',
      body: `${ctx.momentum.explanation} Pick your two most important habits and protect only those for the next three days.`,
      priority: 0.6,
    });
  } else if (ctx.momentum.label === 'improving' && ctx.momentum.delta >= 10) {
    push({
      id: 'momentum-up',
      kind: 'celebration',
      title: 'Momentum is building',
      body: ctx.momentum.explanation,
      priority: 0.4,
    });
  }

  // Habit-specific long streak celebration.
  for (const h of active) {
    const s = habitStreak(h, ctx.index, ctx.today, ctx.weekStartsOn);
    if (s.current >= 14 && s.current % 7 === 0) {
      push({
        id: `habit-streak:${h.id}:${s.current}`,
        kind: 'celebration',
        title: `"${h.name}" — ${s.current} in a row`,
        body: 'This habit is becoming part of who you are.',
        priority: 0.35,
      });
      break;
    }
  }

  return out.sort((a, b) => b.priority - a.priority);
}
