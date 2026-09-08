import { describe, expect, it } from 'vitest';
import {
  addDays,
  dateRange,
  daysBetween,
  dayOfWeek,
  endOfWeek,
  lastNDays,
  parseHHMM,
  startOfWeek,
  toDateKey,
  weekKeyOf,
  monthKeyOf,
  daysInMonth,
} from '../dates';

describe('dates', () => {
  it('formats and adds days across month boundaries', () => {
    expect(toDateKey(new Date(2026, 8, 8))).toBe('2026-09-08');
    expect(addDays('2026-09-30', 1)).toBe('2026-10-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });

  it('computes differences and ranges', () => {
    expect(daysBetween('2026-09-01', '2026-09-08')).toBe(7);
    expect(daysBetween('2026-09-08', '2026-09-01')).toBe(-7);
    expect(dateRange('2026-09-06', '2026-09-08')).toEqual([
      '2026-09-06',
      '2026-09-07',
      '2026-09-08',
    ]);
    expect(dateRange('2026-09-08', '2026-09-06')).toEqual([]);
    expect(lastNDays('2026-09-08', 3)).toEqual([
      '2026-09-06',
      '2026-09-07',
      '2026-09-08',
    ]);
  });

  it('handles weeks starting Monday or Sunday', () => {
    expect(dayOfWeek('2026-09-08')).toBe(2); // Tuesday
    expect(startOfWeek('2026-09-08', 1)).toBe('2026-09-07');
    expect(endOfWeek('2026-09-08', 1)).toBe('2026-09-13');
    expect(startOfWeek('2026-09-08', 0)).toBe('2026-09-06');
    expect(startOfWeek('2026-09-07', 1)).toBe('2026-09-07');
    expect(startOfWeek('2026-09-06', 1)).toBe('2026-08-31');
  });

  it('produces stable week and month keys', () => {
    expect(weekKeyOf('2026-09-07')).toBe(weekKeyOf('2026-09-13'));
    expect(weekKeyOf('2026-09-13')).not.toBe(weekKeyOf('2026-09-14'));
    expect(monthKeyOf('2026-09-08')).toBe('2026-09');
    expect(daysInMonth('2026-02-10')).toBe(28);
    expect(daysInMonth('2024-02-10')).toBe(29);
  });

  it('parses HH:MM', () => {
    expect(parseHHMM('07:30')).toBe(450);
    expect(parseHHMM('23:59')).toBe(1439);
    expect(parseHHMM('24:00')).toBeNull();
    expect(parseHHMM('x')).toBeNull();
  });
});
