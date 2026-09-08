import { describe, expect, it } from 'vitest';
import {
  levelFromXP,
  levelState,
  rankForLevel,
  xpForHabit,
  xpForLevel,
  xpToReachLevel,
  nextRank,
} from '../xp';

describe('xp table', () => {
  it('maps difficulty to default XP', () => {
    expect(xpForHabit({ difficulty: 'easy' })).toBe(10);
    expect(xpForHabit({ difficulty: 'medium' })).toBe(20);
    expect(xpForHabit({ difficulty: 'hard' })).toBe(40);
    expect(xpForHabit({ difficulty: 'epic' })).toBe(75);
  });

  it('honours overrides and custom tables', () => {
    expect(xpForHabit({ difficulty: 'easy', xpOverride: 33 })).toBe(33);
    expect(
      xpForHabit(
        { difficulty: 'easy' },
        { easy: 5, medium: 1, hard: 1, epic: 1 },
      ),
    ).toBe(5);
    expect(xpForHabit({ difficulty: 'hard', xpOverride: 0 })).toBe(40);
  });
});

describe('level curve', () => {
  it('grows linearly per level', () => {
    expect(xpForLevel(1)).toBe(100);
    expect(xpForLevel(2)).toBe(150);
    expect(xpForLevel(24)).toBe(1250);
  });

  it('cumulative XP is consistent with per-level XP', () => {
    expect(xpToReachLevel(1)).toBe(0);
    expect(xpToReachLevel(2)).toBe(100);
    expect(xpToReachLevel(3)).toBe(250);
    let sum = 0;
    for (let l = 1; l < 40; l++) {
      expect(xpToReachLevel(l)).toBe(sum);
      sum += xpForLevel(l);
    }
  });

  it('inverts cumulative XP to level at every boundary', () => {
    for (let l = 1; l <= 80; l++) {
      const base = xpToReachLevel(l);
      expect(levelFromXP(base)).toBe(l);
      expect(levelFromXP(base - 1)).toBe(Math.max(1, l - 1));
      expect(levelFromXP(base + xpForLevel(l) - 1)).toBe(l);
    }
    expect(levelFromXP(0)).toBe(1);
    expect(levelFromXP(-50)).toBe(1);
  });

  it('computes level state', () => {
    const s = levelState(xpToReachLevel(24) + 1025);
    expect(s.level).toBe(24);
    expect(s.xpIntoLevel).toBe(1025);
    expect(s.xpForLevel).toBe(1250);
    expect(s.progress).toBeCloseTo(0.82);
    expect(s.rank).toBe('ELITE');
    expect(s.title).toBe('Iron Mind');
  });
});

describe('ranks', () => {
  it('assigns ranks by level', () => {
    expect(rankForLevel(1)).toBe('ROOKIE');
    expect(rankForLevel(4)).toBe('ROOKIE');
    expect(rankForLevel(5)).toBe('DISCIPLINED');
    expect(rankForLevel(10)).toBe('WARRIOR');
    expect(rankForLevel(20)).toBe('ELITE');
    expect(rankForLevel(35)).toBe('MASTER');
    expect(rankForLevel(50)).toBe('LEGEND');
    expect(rankForLevel(99)).toBe('LEGEND');
  });

  it('finds the next rank', () => {
    expect(nextRank(1)).toEqual({ rank: 'DISCIPLINED', level: 5 });
    expect(nextRank(50)).toBeNull();
  });
});
