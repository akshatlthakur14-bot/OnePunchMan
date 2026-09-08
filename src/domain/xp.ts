import type {
  Difficulty,
  Habit,
  LevelState,
  Rank,
  Settings,
  XPTransaction,
} from './types';

export const DEFAULT_XP_TABLE: Record<Difficulty, number> = {
  easy: 10,
  medium: 20,
  hard: 40,
  epic: 75,
};

export const DIFFICULTY_ORDER: Difficulty[] = [
  'easy',
  'medium',
  'hard',
  'epic',
];

export function xpForHabit(
  habit: Pick<Habit, 'difficulty' | 'xpOverride'>,
  table: Record<Difficulty, number> = DEFAULT_XP_TABLE,
): number {
  if (typeof habit.xpOverride === 'number' && habit.xpOverride > 0) {
    return Math.round(habit.xpOverride);
  }
  return table[habit.difficulty];
}

/**
 * XP needed to advance from `level` to `level + 1`.
 * Linear growth keeps early levels quick and later levels meaningful:
 * L1→2 = 100, L2→3 = 150, … L24→25 = 1250.
 */
export function xpForLevel(level: number): number {
  return 100 + (Math.max(1, level) - 1) * 50;
}

/** Cumulative XP required to *reach* `level` (level 1 = 0 XP). */
export function xpToReachLevel(level: number): number {
  const n = Math.max(1, level) - 1;
  // Σ_{k=1..n} (100 + (k-1)·50) = 100n + 50·n(n-1)/2
  return 100 * n + (50 * n * (n - 1)) / 2;
}

export function levelFromXP(totalXP: number): number {
  const xp = Math.max(0, totalXP);
  // Solve 25n² + 75n − xp ≤ 0 for n, then verify.
  let level = Math.floor((-75 + Math.sqrt(75 * 75 + 100 * xp)) / 50) + 1;
  while (xpToReachLevel(level + 1) <= xp) level++;
  while (level > 1 && xpToReachLevel(level) > xp) level--;
  return level;
}

export const RANKS: Array<{ rank: Rank; minLevel: number; title: string }> = [
  { rank: 'ROOKIE', minLevel: 1, title: 'Kindling' },
  { rank: 'DISCIPLINED', minLevel: 5, title: 'Tempered' },
  { rank: 'WARRIOR', minLevel: 10, title: 'Iron Will' },
  { rank: 'ELITE', minLevel: 20, title: 'Iron Mind' },
  { rank: 'MASTER', minLevel: 35, title: 'Forgemaster' },
  { rank: 'LEGEND', minLevel: 50, title: 'Legend' },
];

export function rankForLevel(level: number): Rank {
  let rank: Rank = 'ROOKIE';
  for (const r of RANKS) if (level >= r.minLevel) rank = r.rank;
  return rank;
}

export function titleForLevel(level: number): string {
  let title = RANKS[0]!.title;
  for (const r of RANKS) if (level >= r.minLevel) title = r.title;
  return title;
}

export function nextRank(level: number): { rank: Rank; level: number } | null {
  const next = RANKS.find((r) => r.minLevel > level);
  return next ? { rank: next.rank, level: next.minLevel } : null;
}

export function levelState(totalXP: number): LevelState {
  const level = levelFromXP(totalXP);
  const base = xpToReachLevel(level);
  const need = xpForLevel(level);
  const into = Math.max(0, totalXP - base);
  return {
    level,
    rank: rankForLevel(level),
    totalXP,
    xpIntoLevel: into,
    xpForLevel: need,
    progress: Math.min(1, into / need),
    title: titleForLevel(level),
  };
}

export function totalXP(log: readonly XPTransaction[]): number {
  let sum = 0;
  for (const t of log) sum += t.amount;
  return sum;
}

export function xpTableFromSettings(settings: Pick<Settings, 'xpTable'>) {
  return { ...DEFAULT_XP_TABLE, ...settings.xpTable };
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  epic: 'Epic',
};
