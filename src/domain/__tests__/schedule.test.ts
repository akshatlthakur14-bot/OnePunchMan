import { describe, expect, it } from 'vitest';
import {
  expectedSessions,
  isDueOn,
  matchesSchedule,
  describeFrequency,
} from '../schedule';
import { completion, habit, index, TODAY } from './fixtures';

describe('schedule', () => {
  it('matches basic frequencies', () => {
    expect(matchesSchedule({ kind: 'daily' }, '2026-09-08')).toBe(true);
    expect(matchesSchedule({ kind: 'weekdays' }, '2026-09-08')).toBe(true); // Tue
    expect(matchesSchedule({ kind: 'weekdays' }, '2026-09-06')).toBe(false); // Sun
    expect(matchesSchedule({ kind: 'weekends' }, '2026-09-06')).toBe(true);
    expect(matchesSchedule({ kind: 'days', days: [1, 3] }, '2026-09-08')).toBe(
      false,
    );
    expect(matchesSchedule({ kind: 'days', days: [1, 2] }, '2026-09-08')).toBe(
      true,
    );
  });

  it('respects start/end dates and archive', () => {
    const h = habit({
      id: 'a',
      startDate: '2026-09-05',
      endDate: '2026-09-07',
    });
    const idx = index([]);
    expect(isDueOn(h, '2026-09-04', idx.completionsByKey)).toBe(false);
    expect(isDueOn(h, '2026-09-06', idx.completionsByKey)).toBe(true);
    expect(isDueOn(h, '2026-09-08', idx.completionsByKey)).toBe(false);
    expect(
      isDueOn({ ...h, archived: true }, '2026-09-06', idx.completionsByKey),
    ).toBe(false);
  });

  it('per-week habits stop being due once the quota is met', () => {
    const h = habit({ id: 'run', frequency: { kind: 'perWeek', times: 2 } });
    // Week of Mon 2026-09-07.
    const idx = index([
      completion('run', '2026-09-07'),
      completion('run', '2026-09-08'),
    ]);
    expect(isDueOn(h, '2026-09-07', idx.completionsByKey)).toBe(true); // done that day
    expect(isDueOn(h, '2026-09-09', idx.completionsByKey)).toBe(false); // quota met
    const partial = index([completion('run', '2026-09-07')]);
    expect(isDueOn(h, '2026-09-09', partial.completionsByKey)).toBe(true);
  });

  it('counts expected sessions', () => {
    const daily = habit({ id: 'd', startDate: '2026-09-01' });
    expect(expectedSessions(daily, '2026-09-01', '2026-09-30')).toBe(30);
    const weekdays = habit({
      id: 'w',
      frequency: { kind: 'weekdays' },
      startDate: '2026-09-07',
    });
    expect(expectedSessions(weekdays, '2026-09-07', '2026-09-13')).toBe(5);
    const perWeek = habit({
      id: 'p',
      frequency: { kind: 'perWeek', times: 3 },
      startDate: '2026-09-07',
    });
    expect(expectedSessions(perWeek, '2026-09-07', '2026-09-20')).toBe(6);
    expect(expectedSessions(perWeek, TODAY, TODAY)).toBe(1);
  });

  it('describes frequency', () => {
    expect(describeFrequency({ kind: 'perWeek', times: 3 })).toBe(
      '3× per week',
    );
    expect(describeFrequency({ kind: 'days', days: [5, 1] })).toBe('Mon · Fri');
  });
});
