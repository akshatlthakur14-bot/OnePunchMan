import { describe, expect, it } from 'vitest';
import { generateQuests, isQuestExpired, questProgress } from '../quests';
import { completion, habit, index, streakOf, TODAY } from './fixtures';

describe('quests', () => {
  const habits = [
    habit({ id: 'a' }),
    habit({ id: 'b' }),
    habit({ id: 'c' }),
    habit({ id: 'd' }),
    habit({ id: 'e' }),
  ];

  it('generates nothing without habits', () => {
    expect(generateQuests([], TODAY, index([]))).toEqual([]);
  });

  it('generates daily, weekly and monthly quests sized to the habit load', () => {
    const qs = generateQuests(habits, TODAY, index([]));
    expect(qs.map((q) => q.period)).toEqual(['daily', 'weekly', 'monthly']);
    const daily = qs[0]!;
    expect(daily.rule).toEqual({ kind: 'completeHabits', count: 4 });
    expect(daily.reward.xp).toBe(100);
    const weekly = qs[1]!;
    // 5 habits × 7 days × 0.75 ≈ 26
    expect(weekly.rule).toEqual({ kind: 'completeHabits', count: 26 });
    expect(weekly.reward.xp).toBe(500);
    expect(qs[2]!.rule).toEqual({ kind: 'consistency', percent: 85 });
  });

  it('tracks daily progress and completion', () => {
    const qs = generateQuests(habits, TODAY, index([]));
    const daily = qs[0]!;
    const idx = index([completion('a', TODAY), completion('b', TODAY)]);
    const p = questProgress(daily, habits, idx, TODAY);
    expect(p.current).toBe(2);
    expect(p.target).toBe(4);
    expect(p.progress).toBe(0.5);
    expect(p.complete).toBe(false);
    const full = index(['a', 'b', 'c', 'd'].map((id) => completion(id, TODAY)));
    expect(questProgress(daily, habits, full, TODAY).complete).toBe(true);
  });

  it('measures monthly consistency only up to today and completes late in the month', () => {
    const one = [habit({ id: 'a', startDate: '2026-09-01' })];
    const qs = generateQuests(one, TODAY, index([]));
    const monthly = qs[2]!;
    // 8 days in September so far, all done: 100% but too early to complete.
    const early = questProgress(
      monthly,
      one,
      index(streakOf('a', TODAY, 8)),
      TODAY,
    );
    expect(early.current).toBe(100);
    expect(early.complete).toBe(false);
    // Day 25: 70% elapsed → eligible.
    const late = questProgress(
      monthly,
      one,
      index(streakOf('a', '2026-09-25', 25)),
      '2026-09-25',
    );
    expect(late.current).toBe(100);
    expect(late.complete).toBe(true);
    // Month over, 80% → complete.
    const done = questProgress(
      monthly,
      one,
      index(streakOf('a', '2026-09-30', 27)),
      '2026-10-02',
    );
    expect(done.current).toBe(90);
    expect(done.complete).toBe(true);
  });

  it('expires quests when their period ends', () => {
    const qs = generateQuests(habits, TODAY, index([]));
    expect(isQuestExpired(qs[0]!, TODAY)).toBe(false);
    expect(isQuestExpired(qs[0]!, '2026-09-09')).toBe(true);
    expect(isQuestExpired(qs[1]!, '2026-09-13')).toBe(false);
    expect(isQuestExpired(qs[1]!, '2026-09-14')).toBe(true);
    expect(isQuestExpired(qs[2]!, '2026-10-01')).toBe(true);
  });
});
