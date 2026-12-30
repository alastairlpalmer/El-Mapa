import { describe, expect, it } from 'vitest';
import { formatDays, formatMinutes, formatWeekday } from '@/ui/duration';

describe('duration text', () => {
  it('writes minutes', () => {
    expect([0, 59.6, 60, 75, 33_000].map(formatMinutes)).toEqual([
      '0 min',
      '1h',
      '1h',
      '1h 15m',
      '550h',
    ]);
  });

  it('writes a long time in years and months', () => {
    expect([1, 21, 90, 365, 400, 2200].map(formatDays)).toEqual([
      '1 week',
      '3 weeks',
      '3 months',
      '1 year',
      '1 year and 1 month',
      '6 years',
    ]);
  });

  it('names the weekday', () => {
    expect(formatWeekday('2026-12-30')).toBe('Wed');
  });
});
