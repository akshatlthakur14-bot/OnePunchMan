import { describe, expect, it } from 'vitest';
import { computeDailyScore, completionRate } from '../score';
import { computeMomentum } from '../momentum';
import { addDays, lastNDays } from '../dates';
import { completion, habit, index, streakOf, TODAY } from './fixtures';

describe('daily score', () => {
  const easy = habit({ id: 'e', difficulty: 'easy' });
  const hard = habit({ id: 'h', difficulty: 'hard' });

  it('is null when nothing is due', () => {
    const s = computeDailyScore([], TODAY, index([]), 0);
    expect(s.score).toBeNull();
  });

  it('is 100 for a perfect day with a long streak and perfect week', () => {
    const c = [...streakOf('e', TODAY, 7, 10), ...streakOf('h', TODAY, 7, 40)];
    const s = computeDailyScore([easy, hard], TODAY, index(c), 30);
    expect(s.score).toBe(100);
    expect(s.completed).toBe(2);
    expect(s.due).toBe(2);
  });

  it('weights difficulty: completing the hard habit scores more than the easy one', () => {
    const onlyEasy = computeDailyScore(
      [easy, hard],
      TODAY,
      index([completion('e', TODAY, 10)]),
      0,
    );
    const onlyHard = computeDailyScore(
      [easy, hard],
      TODAY,
      index([completion('h', TODAY, 40)]),
      0,
    );
    expect(onlyHard.score!).toBeGreaterThan(onlyEasy.score!);
    expect(onlyEasy.breakdown.completion).toBe(30);
    expect(onlyHard.breakdown.difficulty).toBe(12);
  });

  it('streak contributes up to 10 points', () => {
    const c = [...streakOf('e', TODAY, 1, 10)];
    const zero = computeDailyScore([easy], TODAY, index(c), 0);
    const long = computeDailyScore([easy], TODAY, index(c), 30);
    expect(long.score! - zero.score!).toBe(10);
  });
});

describe('completionRate', () => {
  it('returns null with nothing due', () => {
    expect(completionRate([], lastNDays(TODAY, 7), index([]))).toBeNull();
  });
  it('computes done / due', () => {
    const a = habit({ id: 'a' });
    const rate = completionRate(
      [a],
      lastNDays(TODAY, 4),
      index(streakOf('a', TODAY, 2)),
    );
    expect(rate).toBe(0.5);
  });
});

describe('momentum', () => {
  const a = habit({ id: 'a' });

  it('is improving when this week beats last week', () => {
    const c = [
      ...streakOf('a', TODAY, 7),
      ...streakOf('a', addDays(TODAY, -7), 3),
    ];
    const m = computeMomentum([a], index(c), TODAY);
    expect(m.label).toBe('improving');
    expect(m.delta).toBeCloseTo(57, 0);
    expect(m.explanation).toMatch(/more/);
  });

  it('is declining when this week is worse', () => {
    const c = [
      ...streakOf('a', TODAY, 2),
      ...streakOf('a', addDays(TODAY, -7), 7),
    ];
    const m = computeMomentum([a], index(c), TODAY);
    expect(m.label).toBe('declining');
    expect(m.delta).toBeLessThan(0);
  });

  it('is stable within threshold', () => {
    const c = [
      ...streakOf('a', TODAY, 7),
      ...streakOf('a', addDays(TODAY, -7), 7),
    ];
    const m = computeMomentum([a], index(c), TODAY);
    expect(m.label).toBe('stable');
    expect(m.delta).toBe(0);
  });

  it('handles no history gracefully', () => {
    const m = computeMomentum([a], index([]), TODAY);
    expect(m.label).toBe('stable');
    expect(m.explanation.length).toBeGreaterThan(0);
  });
});
