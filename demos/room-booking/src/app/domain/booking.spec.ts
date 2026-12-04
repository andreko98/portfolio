import { describe, expect, it } from 'vitest';

import {
  Booking,
  BookingInput,
  canCancel,
  findConflict,
  fitsSchedule,
  overlaps,
  validateBooking,
  withoutConflicts,
} from './booking';

// Fixed clock: Monday 2026-01-05 08:00 local. Never the real clock.
const NOW = new Date(2026, 0, 5, 8, 0, 0, 0);
const DATE = '2026-01-05';

function input(overrides: Partial<BookingInput> = {}): BookingInput {
  return {
    roomId: 'aurora',
    date: DATE,
    start: '10:00',
    end: '11:00',
    title: 'Reunião',
    owner: 'Ana',
    participants: 2,
    ...overrides,
  };
}

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'b1',
    roomId: 'aurora',
    start: `${DATE}T10:00`,
    end: `${DATE}T11:00`,
    title: 'X',
    owner: 'Y',
    participants: 2,
    ...overrides,
  };
}

describe('validateBooking', () => {
  it('accepts a valid booking', () => {
    const result = validateBooking(input(), [], NOW);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  // business hours + day boundaries
  it('allows exactly 08:00 start', () => {
    expect(validateBooking(input({ start: '08:00', end: '09:00' }), [], NOW).ok).toBe(true);
  });

  it('allows end at exactly 19:00', () => {
    expect(validateBooking(input({ start: '18:00', end: '19:00' }), [], NOW).ok).toBe(true);
  });

  it('rejects start before 08:00', () => {
    expect(validateBooking(input({ start: '07:30', end: '09:00' }), [], NOW).errors).toContain(
      'OUTSIDE_BUSINESS_HOURS',
    );
  });

  it('rejects end after 19:00', () => {
    expect(validateBooking(input({ start: '18:30', end: '19:30' }), [], NOW).errors).toContain(
      'OUTSIDE_BUSINESS_HOURS',
    );
  });

  it('rejects weekends', () => {
    const saturday = '2026-01-10';
    expect(validateBooking(input({ date: saturday }), [], NOW).errors).toContain(
      'OUTSIDE_BUSINESS_HOURS',
    );
  });

  // granularity
  it('rejects non-30-min aligned times', () => {
    expect(validateBooking(input({ start: '10:15', end: '11:00' }), [], NOW).errors).toContain(
      'NOT_ALIGNED',
    );
  });

  it('rejects end <= start', () => {
    expect(validateBooking(input({ start: '11:00', end: '10:00' }), [], NOW).errors).toContain(
      'INVALID_DURATION',
    );
  });

  // duration
  it('allows minimum 30 min', () => {
    expect(validateBooking(input({ start: '10:00', end: '10:30' }), [], NOW).ok).toBe(true);
  });

  it('rejects below 30 min', () => {
    expect(validateBooking(input({ start: '10:00', end: '10:15' }), [], NOW).errors).toContain(
      'INVALID_DURATION',
    );
  });

  it('allows exactly 4 hours', () => {
    expect(validateBooking(input({ start: '10:00', end: '14:00' }), [], NOW).ok).toBe(true);
  });

  it('rejects over 4 hours', () => {
    expect(validateBooking(input({ start: '10:00', end: '14:30' }), [], NOW).errors).toContain(
      'INVALID_DURATION',
    );
  });

  // past
  it('rejects bookings in the past', () => {
    const later = new Date(2026, 0, 5, 12, 0, 0, 0);
    expect(validateBooking(input({ start: '09:00', end: '10:00' }), [], later).errors).toContain(
      'IN_THE_PAST',
    );
  });

  // participants
  it('allows capacity exactly', () => {
    expect(validateBooking(input({ participants: 8 }), [], NOW).ok).toBe(true); // aurora capacity 8
  });

  it('rejects participants over capacity', () => {
    expect(validateBooking(input({ participants: 9 }), [], NOW).errors).toContain(
      'CAPACITY_EXCEEDED',
    );
  });

  it('rejects participants below 1', () => {
    expect(validateBooking(input({ participants: 0 }), [], NOW).errors).toContain(
      'CAPACITY_EXCEEDED',
    );
  });

  // title / owner
  it('rejects short title', () => {
    expect(validateBooking(input({ title: 'ab' }), [], NOW).errors).toContain('TITLE_INVALID');
  });

  it('rejects long title', () => {
    expect(validateBooking(input({ title: 'a'.repeat(81) }), [], NOW).errors).toContain(
      'TITLE_INVALID',
    );
  });

  it('rejects short owner', () => {
    expect(validateBooking(input({ owner: 'a' }), [], NOW).errors).toContain('OWNER_INVALID');
  });

  // conflict (semi-open)
  it('detects conflict in same room', () => {
    expect(validateBooking(input(), [booking()], NOW).errors).toContain('CONFLICT');
  });

  it('no conflict across different rooms', () => {
    expect(validateBooking(input({ roomId: 'orion', participants: 2 }), [booking()], NOW).ok).toBe(
      true,
    );
  });

  it('booking ending at 10:00 does NOT conflict with one starting at 10:00', () => {
    const existing = [booking({ start: `${DATE}T08:00`, end: `${DATE}T10:00` })];
    expect(validateBooking(input({ start: '10:00', end: '11:00' }), existing, NOW).ok).toBe(true);
  });

  it('booking starting at 11:00 does NOT conflict with one ending at 11:00', () => {
    const existing = [booking({ start: `${DATE}T11:00`, end: `${DATE}T12:00` })];
    expect(validateBooking(input({ start: '10:00', end: '11:00' }), existing, NOW).ok).toBe(true);
  });

  it('exposes conflictWith for message', () => {
    const result = validateBooking(input(), [booking({ title: 'Daily' })], NOW);
    expect(result.conflictWith?.title).toBe('Daily');
  });

  it('ignores self when editing (ignoreId)', () => {
    const result = validateBooking(input(), [booking({ id: 'self' })], NOW, 'self');
    expect(result.ok).toBe(true);
  });
});

describe('overlaps (semi-open)', () => {
  it('end == start does not overlap', () => {
    expect(overlaps(8, 10, 10, 12)).toBe(false);
    expect(overlaps(10, 12, 8, 10)).toBe(false);
  });

  it('partial overlap', () => {
    expect(overlaps(8, 11, 10, 12)).toBe(true);
  });
});

describe('findConflict', () => {
  it('only same room', () => {
    expect(findConflict('orion', 0, 1, [booking()])).toBeUndefined();
  });
});

describe('canCancel', () => {
  it('allows future', () => {
    expect(canCancel(booking({ start: `${DATE}T12:00`, end: `${DATE}T13:00` }), NOW)).toBe(true);
  });

  it('rejects past', () => {
    expect(canCancel(booking({ start: `${DATE}T07:00`, end: `${DATE}T08:00` }), NOW)).toBe(false);
  });

  it('rejects booking that has already started (start == now is not allowed)', () => {
    expect(canCancel(booking({ start: `${DATE}T08:00`, end: `${DATE}T09:00` }), NOW)).toBe(false);
  });
});

describe('impossible dates', () => {
  it('rejects a date that does not exist instead of rolling it over', () => {
    const result = validateBooking(input({ date: '2026-02-31' }), [], NOW);
    expect(result.errors).toContain('INVALID_DATE');
  });
});

describe('fitsSchedule (stored data)', () => {
  it('accepts a booking inside business hours on the 30-min grid', () => {
    expect(fitsSchedule(booking())).toBe(true);
  });

  it.each([
    ['off the 30-min grid', { start: `${DATE}T10:15`, end: `${DATE}T11:15` }],
    ['before opening', { start: `${DATE}T07:30`, end: `${DATE}T08:30` }],
    ['after closing', { start: `${DATE}T18:30`, end: `${DATE}T19:30` }],
    ['on a weekend', { start: '2026-01-10T10:00', end: '2026-01-10T11:00' }],
    ['across two days', { start: `${DATE}T18:00`, end: '2026-01-06T09:00' }],
    ['with a malformed date', { start: 'not-a-date', end: `${DATE}T11:00` }],
  ])('rejects a booking %s', (_label, overrides) => {
    expect(fitsSchedule(booking(overrides))).toBe(false);
  });
});

describe('withoutConflicts', () => {
  it('keeps the first of two overlapping bookings in the same room', () => {
    const first = booking({ id: 'a' });
    const overlapping = booking({ id: 'b', start: `${DATE}T10:30`, end: `${DATE}T11:30` });
    const otherRoom = booking({ id: 'c', roomId: 'orion' });
    expect(withoutConflicts([first, overlapping, otherRoom]).map((b) => b.id)).toEqual(['a', 'c']);
  });
});
