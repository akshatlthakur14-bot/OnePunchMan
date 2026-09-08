import type {
  BossDefinition,
  BossProgress,
  DateKey,
  Habit,
  HabitCompletion,
  WeekKey,
} from './types';
import {
  dateRange,
  daysBetween,
  endOfWeek,
  startOfWeek,
  weekKeyOf,
} from './dates';
import type { ActivityIndex } from './streaks';
import { dueHabitsOn } from './streaks';
import { xpForHabit, DEFAULT_XP_TABLE } from './xp';

export const BOSSES: BossDefinition[] = [
  {
    id: 'procrastinator',
    name: 'The Procrastinator',
    title: 'Lord of Later',
    description:
      'Feeds on "tomorrow". Every habit you complete before noon deals bonus damage.',
    weakness: 'focus',
    accent: 'violet',
    glyph: 'Hourglass',
  },
  {
    id: 'distractor',
    name: 'The Distractor',
    title: 'Herald of Noise',
    description:
      'Thrives on scattered attention. Focus and learning habits cut through it.',
    weakness: 'learning',
    accent: 'sky',
    glyph: 'Radio',
  },
  {
    id: 'sleep-thief',
    name: 'The Sleep Thief',
    title: 'Warden of the Late Hours',
    description:
      'Steals your mornings by stealing your nights. Recovery habits are its weakness.',
    weakness: 'recovery',
    accent: 'slate',
    glyph: 'MoonStar',
  },
  {
    id: 'comfort-zone',
    name: 'The Comfort Zone',
    title: 'Keeper of the Soft Chair',
    description:
      'Whispers that you have done enough. Fitness habits deal double damage.',
    weakness: 'fitness',
    accent: 'ember',
    glyph: 'Armchair',
  },
  {
    id: 'chaos',
    name: 'The Chaos',
    title: 'Unmaker of Plans',
    description:
      'Grows when the week has no structure. Every completed habit lands a blow.',
    weakness: 'health',
    accent: 'rose',
    glyph: 'Tornado',
  },
];

export const BOSS_WEAKNESS_MULTIPLIER = 2;
export const BOSS_BASE_REWARD_XP = 250;
export const BOSS_MIN_HP = 300;
export const BOSS_HP_RATIO = 0.65;

/** Deterministic boss for a week. */
export function bossForWeek(weekKey: WeekKey): BossDefinition {
  let hash = 0;
  for (let i = 0; i < weekKey.length; i++) {
    hash = (hash * 31 + weekKey.charCodeAt(i)) >>> 0;
  }
  return BOSSES[hash % BOSSES.length]!;
}

/**
 * Boss HP scales to ~65% of the XP the user *could* earn in the week: a
 * consistent (70%+) week wins, weakness bonuses make a decent week winnable,
 * and a perfect week wins comfortably.
 */
export function bossHP(
  habits: readonly Habit[],
  weekStart: DateKey,
  index: ActivityIndex,
  weekStartsOn: 0 | 1 = 1,
  xpTable = DEFAULT_XP_TABLE,
): number {
  const active = habits.filter((h) => !h.archived);
  let potential = 0;
  for (const d of dateRange(weekStart, endOfWeek(weekStart, weekStartsOn))) {
    for (const h of dueHabitsOn(active, d, index, weekStartsOn)) {
      potential += xpForHabit(h, xpTable);
    }
  }
  return Math.max(
    BOSS_MIN_HP,
    Math.round((potential * BOSS_HP_RATIO) / 10) * 10,
  );
}

export function bossDamageFor(
  completion: Pick<HabitCompletion, 'xp'>,
  habit: Pick<Habit, 'categoryId'> | undefined,
  boss: BossDefinition,
): number {
  if (habit && habit.categoryId === boss.weakness) {
    return completion.xp * BOSS_WEAKNESS_MULTIPLIER;
  }
  return completion.xp;
}

export function bossDamageInWeek(
  habits: readonly Habit[],
  weekStart: DateKey,
  index: ActivityIndex,
  boss: BossDefinition,
  weekStartsOn: 0 | 1 = 1,
): number {
  const byId = new Map(habits.map((h) => [h.id, h]));
  let damage = 0;
  for (const d of dateRange(weekStart, endOfWeek(weekStart, weekStartsOn))) {
    for (const c of index.completionsByDate.get(d) ?? []) {
      damage += bossDamageFor(c, byId.get(c.habitId), boss);
    }
  }
  return damage;
}

export function computeBossProgress(
  habits: readonly Habit[],
  today: DateKey,
  index: ActivityIndex,
  weekStartsOn: 0 | 1 = 1,
  xpTable = DEFAULT_XP_TABLE,
  hpOverride?: number,
): BossProgress {
  const weekStart = startOfWeek(today, weekStartsOn);
  const weekKey = weekKeyOf(today, weekStartsOn);
  const boss = bossForWeek(weekKey);
  const hp =
    hpOverride ?? bossHP(habits, weekStart, index, weekStartsOn, xpTable);
  const damage = bossDamageInWeek(habits, weekStart, index, boss, weekStartsOn);
  const remaining = Math.max(0, hp - damage);
  return {
    weekKey,
    boss,
    hp,
    damage,
    remaining,
    progress: hp === 0 ? 1 : Math.min(1, damage / hp),
    daysLeft: daysBetween(today, endOfWeek(today, weekStartsOn)),
    defeated: damage >= hp,
  };
}

export function bossRewardXP(hp: number): number {
  return BOSS_BASE_REWARD_XP + Math.round(hp * 0.1);
}
