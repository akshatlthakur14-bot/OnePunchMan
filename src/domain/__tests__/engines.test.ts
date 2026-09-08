import { describe, expect, it } from 'vitest';
import { attributeScoreFromXP, computeAttributes } from '../attributes';
import { computeSynergies } from '../synergy';
import { projectHabit } from '../projection';
import { newlyUnlocked } from '../achievements';
import { computeStreaks } from '../streaks';
import { levelState } from '../xp';
import { generateInsights } from '../insights';
import { computeMomentum } from '../momentum';
import { generateWeeklyReview } from '../review';
import { findRecoverableDay, recoveryPlan } from '../shields';
import { suggestStarterHabits } from '../starter';
import { addDays, lastNDays } from '../dates';
import { completion, habit, index, streakOf, TODAY } from './fixtures';

describe('attributes', () => {
  it('uses a diminishing-returns curve', () => {
    expect(attributeScoreFromXP(0)).toBe(0);
    expect(attributeScoreFromXP(450)).toBeGreaterThanOrEqual(84);
    expect(attributeScoreFromXP(450)).toBeLessThanOrEqual(86);
    expect(attributeScoreFromXP(5000)).toBe(100);
  });

  it('attributes credit contributing habits and trend', () => {
    const h = habit({ id: 'a', attribute: 'fitness' });
    const attrs = computeAttributes(
      [h],
      index(streakOf('a', TODAY, 20, 40)),
      TODAY,
      20,
    );
    const fitness = attrs.find((a) => a.id === 'fitness')!;
    expect(fitness.score).toBeGreaterThan(80);
    expect(fitness.trend).toBeGreaterThan(0);
    expect(fitness.contributors[0]).toEqual({ habitId: 'a', xp: 800 });
    expect(attrs.find((a) => a.id === 'learning')!.score).toBe(0);
  });
});

describe('synergy', () => {
  it('detects that B is more likely on days A was done', () => {
    const a = habit({ id: 'a' });
    const b = habit({ id: 'b' });
    const c = [];
    // 20 days: on even offsets do both, on odd offsets do neither.
    for (let i = 0; i < 20; i++) {
      const d = addDays(TODAY, -i);
      if (i % 2 === 0) c.push(completion('a', d), completion('b', d));
    }
    const s = computeSynergies([a, b], index(c), TODAY);
    expect(s.length).toBeGreaterThan(0);
    expect(s[0]!.lift).toBe(100);
  });

  it('needs enough samples', () => {
    const a = habit({ id: 'a' });
    const b = habit({ id: 'b' });
    const c = [completion('a', TODAY), completion('b', TODAY)];
    expect(computeSynergies([a, b], index(c), TODAY)).toEqual([]);
  });
});

describe('projection', () => {
  it('projects sessions and amounts from recent behaviour', () => {
    const run = habit({ id: 'run', type: 'quantity', target: 5, unit: 'km' });
    // Completed every other day for 30 days → 50%.
    const c = [];
    for (let i = 0; i < 30; i += 2)
      c.push(completion('run', addDays(TODAY, -i), 40, 8, 5));
    const p = projectHabit(run, index(c), TODAY, 30);
    expect(p.sessions).toBe(15);
    expect(p.amount).toBe(75);
    expect(p.unit).toBe('km');
    const year = projectHabit(run, index(c), TODAY, 365);
    expect(year.sessions).toBeGreaterThan(170);
  });

  it('assumes 70% for brand-new habits', () => {
    const fresh = habit({ id: 'n', startDate: TODAY });
    const p = projectHabit(fresh, index([]), TODAY, 30);
    expect(p.sessions).toBe(21);
  });
});

describe('achievements', () => {
  it('unlocks first flame and 7-day warrior', () => {
    const h = habit({ id: 'a' });
    const completions = streakOf('a', TODAY, 7);
    const idx = index(completions);
    const ctx = {
      habits: [h],
      completions,
      index: idx,
      streak: computeStreaks([h], idx, TODAY),
      level: levelState(0),
      today: TODAY,
      bossesDefeated: 0,
      questsCompleted: 0,
      weekStartsOn: 1 as const,
    };
    const ids = newlyUnlocked(ctx, new Set()).map((a) => a.id);
    expect(ids).toContain('first-flame');
    expect(ids).toContain('seven-day-warrior');
    expect(ids).toContain('perfect-week');
    expect(ids).not.toContain('iron-discipline');
    expect(newlyUnlocked(ctx, new Set(ids))).toEqual([]);
  });
});

describe('insights', () => {
  it('warns about a streak at risk in the evening', () => {
    const h = habit({ id: 'a' });
    const completions = streakOf('a', addDays(TODAY, -1), 5);
    const idx = index(completions);
    const out = generateInsights({
      habits: [h],
      completions,
      index: idx,
      streak: computeStreaks([h], idx, TODAY),
      momentum: computeMomentum([h], idx, TODAY),
      synergies: [],
      today: TODAY,
      hour: 20,
      weekStartsOn: 1,
    });
    expect(out[0]!.id).toBe('streak-risk');
    expect(out[0]!.kind).toBe('warning');
  });

  it('recommends creating a habit when there are none', () => {
    const out = generateInsights({
      habits: [],
      completions: [],
      index: index([]),
      streak: computeStreaks([], index([]), TODAY),
      momentum: computeMomentum([], index([]), TODAY),
      synergies: [],
      today: TODAY,
      hour: 9,
      weekStartsOn: 1,
    });
    expect(out).toHaveLength(1);
    expect(out[0]!.id).toBe('no-habits');
  });
});

describe('weekly review', () => {
  it('summarises a week', () => {
    const a = habit({ id: 'a' });
    const b = habit({ id: 'b' });
    const c = [
      ...streakOf('a', '2026-09-06', 7),
      ...streakOf('b', '2026-09-06', 3),
    ];
    const r = generateWeeklyReview(
      [a, b],
      c,
      index(c),
      '2026-09-03',
      undefined,
    );
    expect(r.weekKey).toBe('2026-W36');
    expect(r.habitsCompleted).toBe(10);
    expect(r.completionRate).toBeCloseTo(10 / 14);
    expect(r.bestHabitId).toBe('a');
    expect(r.weakestHabitId).toBe('b');
    expect(r.xpEarned).toBe(200);
    expect(r.insight.length).toBeGreaterThan(10);
    expect(r.recommendation.length).toBeGreaterThan(10);
  });
});

describe('shields & recovery', () => {
  it('finds yesterday as recoverable when missed', () => {
    const h = habit({ id: 'a' });
    const c = streakOf('a', addDays(TODAY, -2), 5);
    expect(findRecoverableDay([h], index(c), TODAY)).toBe(addDays(TODAY, -1));
    expect(
      findRecoverableDay([h], index(c, [addDays(TODAY, -1)]), TODAY),
    ).toBeNull();
    expect(
      findRecoverableDay(
        [h],
        index(streakOf('a', addDays(TODAY, -1), 3)),
        TODAY,
      ),
    ).toBeNull();
  });

  it('builds a recovery plan from the most reliable, easiest habits', () => {
    const habits = [
      habit({ id: 'x', difficulty: 'epic' }),
      habit({ id: 'y', difficulty: 'easy' }),
      habit({ id: 'z', difficulty: 'medium' }),
      habit({ id: 'w', difficulty: 'hard' }),
    ];
    const plan = recoveryPlan(habits, [
      { habitId: 'x', rate: 0.2, due: 7 },
      { habitId: 'y', rate: 0.9, due: 7 },
      { habitId: 'z', rate: 0.9, due: 7 },
      { habitId: 'w', rate: 0.5, due: 7 },
    ]);
    expect(plan.map((h) => h.id)).toEqual(['y', 'z', 'w']);
  });
});

describe('starter habits', () => {
  it('suggests a balanced set sized by ambition', () => {
    expect(suggestStarterHabits(['fitness', 'mind'], 'casual')).toHaveLength(3);
    expect(suggestStarterHabits(['fitness', 'mind'], 'balanced')).toHaveLength(
      5,
    );
    const relentless = suggestStarterHabits(
      ['fitness', 'mind', 'learning'],
      'relentless',
    );
    expect(relentless).toHaveLength(8);
    expect(new Set(relentless.map((h) => h.key)).size).toBe(8);
    expect(suggestStarterHabits([], 'casual').length).toBe(3);
    expect(
      suggestStarterHabits(['fitness'], 'casual').every(
        (h) => h.difficulty !== 'hard',
      ),
    ).toBe(true);
  });

  it('lastNDays helper is consistent', () => {
    expect(lastNDays(TODAY, 1)).toEqual([TODAY]);
  });
});
