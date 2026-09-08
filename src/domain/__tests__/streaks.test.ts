import { describe, expect, it } from 'vitest';
import {
  computeStreaks,
  habitStreak,
  nextMilestone,
  summarizeDay,
} from '../streaks';
import { addDays } from '../dates';
import { completion, habit, index, streakOf, TODAY } from './fixtures';

describe('computeStreaks', () => {
  const h = habit({ id: 'a' });

  it('is zero with no activity', () => {
    const s = computeStreaks([h], index([]), TODAY);
    expect(s.current).toBe(0);
    expect(s.longest).toBe(0);
    expect(s.atRisk).toBe(false);
  });

  it('counts consecutive active days including today', () => {
    const s = computeStreaks([h], index(streakOf('a', TODAY, 5)), TODAY);
    expect(s.current).toBe(5);
    expect(s.longest).toBe(5);
    expect(s.todayCounted).toBe(true);
    expect(s.perfectDays).toBe(5);
  });

  it('does not break when today is not done yet, but flags risk', () => {
    const s = computeStreaks(
      [h],
      index(streakOf('a', addDays(TODAY, -1), 4)),
      TODAY,
    );
    expect(s.current).toBe(4);
    expect(s.atRisk).toBe(true);
    expect(s.todayCounted).toBe(false);
  });

  it('breaks on a missed day', () => {
    const c = [
      ...streakOf('a', TODAY, 2),
      ...streakOf('a', addDays(TODAY, -3), 6),
    ];
    const s = computeStreaks([h], index(c), TODAY);
    expect(s.current).toBe(2);
    expect(s.longest).toBe(6);
  });

  it('a shield bridges a missed day', () => {
    const c = [
      ...streakOf('a', TODAY, 2),
      ...streakOf('a', addDays(TODAY, -3), 6),
    ];
    const s = computeStreaks([h], index(c, [addDays(TODAY, -2)]), TODAY);
    expect(s.current).toBe(9);
  });

  it('rest days (nothing due) pass through without breaking', () => {
    const weekdays = habit({ id: 'w', frequency: { kind: 'weekdays' } });
    // Fri 09-04, Mon 09-07, Tue 09-08 done; weekend not due.
    const c = [
      completion('w', '2026-09-04'),
      completion('w', '2026-09-07'),
      completion('w', '2026-09-08'),
    ];
    const s = computeStreaks([weekdays], index(c), TODAY);
    expect(s.current).toBe(3);
  });

  it('a partially completed day still counts for the streak but not as perfect', () => {
    const b = habit({ id: 'b' });
    const c = [
      completion('a', TODAY),
      completion('a', addDays(TODAY, -1)),
      completion('b', addDays(TODAY, -1)),
    ];
    const s = computeStreaks([h, b], index(c), TODAY);
    expect(s.current).toBe(2);
    expect(s.perfectDays).toBe(1);
  });
});

describe('summarizeDay', () => {
  const a = habit({ id: 'a' });
  const b = habit({ id: 'b' });
  it('classifies days', () => {
    expect(summarizeDay([a, b], TODAY, index([])).status).toBe('missed');
    expect(
      summarizeDay([a, b], TODAY, index([completion('a', TODAY)])).status,
    ).toBe('partial');
    expect(
      summarizeDay(
        [a, b],
        TODAY,
        index([completion('a', TODAY), completion('b', TODAY)]),
      ).status,
    ).toBe('perfect');
    expect(summarizeDay([a, b], TODAY, index([], [TODAY])).status).toBe(
      'shielded',
    );
    const later = habit({ id: 'c', startDate: addDays(TODAY, 1) });
    expect(summarizeDay([later], TODAY, index([])).status).toBe('none');
  });

  it('sums XP', () => {
    const s = summarizeDay(
      [a, b],
      TODAY,
      index([completion('a', TODAY, 40), completion('b', TODAY, 10)]),
    );
    expect(s.xp).toBe(50);
    expect(s.completed).toBe(2);
    expect(s.due).toBe(2);
  });
});

describe('habitStreak', () => {
  it('counts per-habit consecutive due days', () => {
    const h = habit({ id: 'a' });
    const s = habitStreak(h, index(streakOf('a', TODAY, 12)), TODAY);
    expect(s.current).toBe(12);
    expect(s.longest).toBe(12);
  });

  it('ignores today when not yet done and resets on a miss', () => {
    const h = habit({ id: 'a' });
    const c = [
      ...streakOf('a', addDays(TODAY, -1), 3),
      ...streakOf('a', addDays(TODAY, -6), 10),
    ];
    const s = habitStreak(h, index(c), TODAY);
    expect(s.current).toBe(3);
    expect(s.longest).toBe(10);
  });
});

describe('milestones', () => {
  it('finds the next milestone', () => {
    expect(nextMilestone(0)).toBe(7);
    expect(nextMilestone(7)).toBe(30);
    expect(nextMilestone(400)).toBeNull();
  });
});
