import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  bossDamageFor,
  bossForWeek,
  bossHP,
  bossRewardXP,
  computeBossProgress,
} from '../boss';
import { completion, habit, index, TODAY } from './fixtures';

describe('boss', () => {
  it('assigns a deterministic boss per week', () => {
    expect(bossForWeek('2026-W37')).toBe(bossForWeek('2026-W37'));
    const ids = new Set(
      ['2026-W36', '2026-W37', '2026-W38', '2026-W39', '2026-W40'].map(
        (w) => bossForWeek(w).id,
      ),
    );
    expect(ids.size).toBeGreaterThan(1);
    expect(BOSSES).toHaveLength(5);
  });

  it('scales HP to ~65% of weekly XP potential with a floor', () => {
    const h = habit({ id: 'a', difficulty: 'medium' }); // 20 XP × 7 = 140 → floor
    expect(bossHP([h], '2026-09-07', index([]))).toBe(300);
    const big = [
      habit({ id: 'x', difficulty: 'epic' }),
      habit({ id: 'y', difficulty: 'hard' }),
    ];
    // (75 + 40) × 7 = 805 × 0.65 = 523 → 520
    expect(bossHP(big, '2026-09-07', index([]))).toBe(520);
  });

  it('doubles damage for the boss weakness', () => {
    const boss = BOSSES.find((b) => b.id === 'comfort-zone')!;
    expect(bossDamageFor({ xp: 40 }, { categoryId: 'fitness' }, boss)).toBe(80);
    expect(bossDamageFor({ xp: 40 }, { categoryId: 'learning' }, boss)).toBe(
      40,
    );
    expect(bossDamageFor({ xp: 40 }, undefined, boss)).toBe(40);
  });

  it('computes weekly progress and defeat', () => {
    const h = habit({ id: 'a', difficulty: 'epic', categoryId: 'learning' });
    const c = [completion('a', '2026-09-07', 75), completion('a', TODAY, 75)];
    const p = computeBossProgress([h], TODAY, index(c));
    expect(p.hp).toBe(Math.max(300, Math.round((75 * 7 * 0.65) / 10) * 10));
    expect(p.damage).toBeGreaterThanOrEqual(150);
    expect(p.remaining).toBe(p.hp - p.damage);
    expect(p.daysLeft).toBe(5);
    expect(p.defeated).toBe(false);
    const all = [
      '2026-09-07',
      '2026-09-08',
      '2026-09-09',
      '2026-09-10',
      '2026-09-11',
      '2026-09-12',
      '2026-09-13',
    ].map((d) => completion('a', d, 75));
    const done = computeBossProgress([h], '2026-09-13', index(all));
    expect(done.defeated).toBe(true);
    expect(done.progress).toBe(1);
  });

  it('rewards scale with HP', () => {
    expect(bossRewardXP(300)).toBe(280);
    expect(bossRewardXP(1000)).toBe(350);
  });
});
