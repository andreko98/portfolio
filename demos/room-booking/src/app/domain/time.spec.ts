import { describe, expect, it } from 'vitest';

import {
  BUSINESS_END_MIN,
  BUSINESS_START_MIN,
  MAX_DURATION_MIN,
  MIN_DURATION_MIN,
  SLOT_MINUTES,
  WEEK_MINUTES,
  addDays,
  formatHM,
  fromISODate,
  isAligned,
  parseLocalISO,
  parseTimeHM,
  slotStarts,
  startOfWeek,
  toISODate,
  toLocalISO,
  weekDays,
} from './time';

describe('constants', () => {
  it('business hours 08:00–19:00, 30-min slots', () => {
    expect(BUSINESS_START_MIN).toBe(8 * 60);
    expect(BUSINESS_END_MIN).toBe(19 * 60);
    expect(SLOT_MINUTES).toBe(30);
    expect(MIN_DURATION_MIN).toBe(30);
    expect(MAX_DURATION_MIN).toBe(4 * 60);
    expect(WEEK_MINUTES).toBe(5 * 11 * 60);
  });
});

describe('ISO local (never toISOString)', () => {
  it('toLocalISO uses local fields', () => {
    const d = new Date(2026, 0, 5, 10, 30, 0, 0);
    expect(toLocalISO(d)).toBe('2026-01-05T10:30');
  });

  it('toISODate', () => {
    expect(toISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('parseLocalISO roundtrip + rejects invalid', () => {
    expect(parseLocalISO('2026-01-05T10:30')?.getMinutes()).toBe(30);
    expect(parseLocalISO('2026-13-05T10:30')).toBeNull();
    expect(parseLocalISO('2026-01-05')).toBeNull();
    expect(parseLocalISO('nope')).toBeNull();
  });

  it('fromISODate', () => {
    const d = fromISODate('2026-01-05', 10, 30);
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([
      2026, 0, 5, 10, 30,
    ]);
  });
});

describe('time', () => {
  it('parseTimeHM', () => {
    expect(parseTimeHM('08:00')).toBe(480);
    expect(parseTimeHM('19:00')).toBe(1140);
    expect(parseTimeHM('24:00')).toBeNull();
    expect(parseTimeHM('8:00')).toBeNull();
  });

  it('formatHM', () => {
    expect(formatHM(480)).toBe('08:00');
    expect(formatHM(1140)).toBe('19:00');
  });

  it('isAligned', () => {
    expect(isAligned(480)).toBe(true);
    expect(isAligned(495)).toBe(false);
  });

  it('slotStarts 08:00..18:30 (22)', () => {
    const s = slotStarts();
    expect(s[0]).toBe(480);
    expect(s[s.length - 1]).toBe(1110);
    expect(s.length).toBe(22);
  });
});

describe('week', () => {
  it('startOfWeek Monday', () => {
    expect(toISODate(startOfWeek(new Date(2026, 0, 7)))).toBe('2026-01-05'); // Wed -> Mon
    expect(toISODate(startOfWeek(new Date(2026, 0, 4)))).toBe('2025-12-29'); // Sun -> Mon
  });

  it('weekDays 5 seg–sex', () => {
    const days = weekDays(startOfWeek(new Date(2026, 0, 7)));
    expect(days.length).toBe(5);
    expect(toISODate(days[4])).toBe('2026-01-09');
  });

  it('addDays', () => {
    expect(toISODate(addDays(new Date(2026, 0, 5), 7))).toBe('2026-01-12');
  });
});
