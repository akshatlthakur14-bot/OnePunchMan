import type {
  AchievementDefinition,
  DateKey,
  Habit,
  HabitCompletion,
  LevelState,
  Rarity,
  StreakState,
} from './types';
import { hourOf, lastNDays } from './dates';
import type { ActivityIndex } from './streaks';
import { summarizeDay } from './streaks';

export interface AchievementContext {
  habits: readonly Habit[];
  completions: readonly HabitCompletion[];
  index: ActivityIndex;
  streak: StreakState;
  level: LevelState;
  today: DateKey;
  bossesDefeated: number;
  questsCompleted: number;
  weekStartsOn: 0 | 1;
}

export interface AchievementSpec extends AchievementDefinition {
  check: (ctx: AchievementContext) => boolean;
}

const learningSessions = (ctx: AchievementContext) => {
  const ids = new Set(
    ctx.habits.filter((h) => h.categoryId === 'learning').map((h) => h.id),
  );
  return ctx.completions.filter((c) => ids.has(c.habitId)).length;
};

const morningCompletions = (ctx: AchievementContext) =>
  ctx.completions.filter((c) => hourOf(c.completedAt) < 9).length;

const consecutivePerfectDays = (ctx: AchievementContext, n: number) => {
  const active = ctx.habits.filter((h) => !h.archived);
  // Ending yesterday or today.
  for (const end of [ctx.today, lastNDays(ctx.today, 2)[0]!]) {
    const days = lastNDays(end, n);
    if (
      days.every(
        (d) =>
          summarizeDay(active, d, ctx.index, ctx.weekStartsOn).status ===
          'perfect',
      )
    ) {
      return true;
    }
  }
  return false;
};

export const ACHIEVEMENTS: AchievementSpec[] = [
  {
    id: 'first-flame',
    name: 'First Flame',
    description: 'Complete your first habit.',
    rarity: 'common',
    icon: 'Flame',
    xp: 25,
    check: (ctx) => ctx.completions.length >= 1,
  },
  {
    id: 'seven-day-warrior',
    name: '7-Day Warrior',
    description: 'Reach a 7-day streak.',
    rarity: 'common',
    icon: 'Swords',
    xp: 100,
    check: (ctx) => ctx.streak.longest >= 7,
  },
  {
    id: 'iron-discipline',
    name: 'Iron Discipline',
    description: 'Reach a 30-day streak.',
    rarity: 'rare',
    icon: 'Shield',
    xp: 400,
    check: (ctx) => ctx.streak.longest >= 30,
  },
  {
    id: 'century',
    name: 'Century',
    description: 'Reach a 100-day streak.',
    rarity: 'epic',
    icon: 'Crown',
    xp: 1500,
    check: (ctx) => ctx.streak.longest >= 100,
  },
  {
    id: 'year-of-fire',
    name: 'Year of Fire',
    description: 'Reach a 365-day streak.',
    rarity: 'legendary',
    icon: 'Sun',
    xp: 5000,
    check: (ctx) => ctx.streak.longest >= 365,
  },
  {
    id: 'knowledge-seeker',
    name: 'Knowledge Seeker',
    description: 'Complete 50 learning sessions.',
    rarity: 'rare',
    icon: 'GraduationCap',
    xp: 300,
    check: (ctx) => learningSessions(ctx) >= 50,
  },
  {
    id: 'early-riser',
    name: 'Early Riser',
    description: 'Complete 30 habits before 9 AM.',
    rarity: 'rare',
    icon: 'Sunrise',
    xp: 300,
    check: (ctx) => morningCompletions(ctx) >= 30,
  },
  {
    id: 'perfect-week',
    name: 'Perfect Week',
    description: '7 consecutive perfect days.',
    rarity: 'epic',
    icon: 'Gem',
    xp: 500,
    check: (ctx) => consecutivePerfectDays(ctx, 7),
  },
  {
    id: 'first-boss',
    name: 'Giant Slayer',
    description: 'Defeat your first weekly boss.',
    rarity: 'rare',
    icon: 'Skull',
    xp: 200,
    check: (ctx) => ctx.bossesDefeated >= 1,
  },
  {
    id: 'boss-hunter',
    name: 'Boss Hunter',
    description: 'Defeat 10 weekly bosses.',
    rarity: 'epic',
    icon: 'Trophy',
    xp: 1000,
    check: (ctx) => ctx.bossesDefeated >= 10,
  },
  {
    id: 'level-10',
    name: 'Warrior',
    description: 'Reach level 10.',
    rarity: 'common',
    icon: 'Zap',
    xp: 150,
    check: (ctx) => ctx.level.level >= 10,
  },
  {
    id: 'level-25',
    name: 'Elite',
    description: 'Reach level 25.',
    rarity: 'rare',
    icon: 'Star',
    xp: 500,
    check: (ctx) => ctx.level.level >= 25,
  },
  {
    id: 'level-50',
    name: 'Legend',
    description: 'Reach level 50.',
    rarity: 'legendary',
    icon: 'Sparkles',
    xp: 2500,
    check: (ctx) => ctx.level.level >= 50,
  },
  {
    id: 'hundred-sessions',
    name: 'Hundred Hammers',
    description: 'Complete 100 habit sessions.',
    rarity: 'common',
    icon: 'Hammer',
    xp: 200,
    check: (ctx) => ctx.completions.length >= 100,
  },
  {
    id: 'thousand-sessions',
    name: 'Thousand Hammers',
    description: 'Complete 1,000 habit sessions.',
    rarity: 'epic',
    icon: 'Anvil',
    xp: 2000,
    check: (ctx) => ctx.completions.length >= 1000,
  },
  {
    id: 'quest-master',
    name: 'Quest Master',
    description: 'Complete 25 quests.',
    rarity: 'rare',
    icon: 'ScrollText',
    xp: 400,
    check: (ctx) => ctx.questsCompleted >= 25,
  },
];

export const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

export const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary'];

/** Returns ids of achievements that are satisfied but not yet unlocked. */
export function newlyUnlocked(
  ctx: AchievementContext,
  unlockedIds: ReadonlySet<string>,
): AchievementSpec[] {
  return ACHIEVEMENTS.filter((a) => !unlockedIds.has(a.id) && a.check(ctx));
}
