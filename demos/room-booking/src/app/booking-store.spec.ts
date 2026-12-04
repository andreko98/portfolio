import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { BookingStore, STORAGE_KEY, parseBookings } from './booking-store';
import { Booking } from './domain/booking';
import { addDays, startOfWeek, toISODate } from './domain/time';

// A weekday far enough ahead that it is never in the past.
const DAY = toISODate(addDays(startOfWeek(new Date()), 14));

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'b1',
    roomId: 'aurora',
    start: `${DAY}T10:00`,
    end: `${DAY}T11:00`,
    title: 'Planejamento',
    owner: 'Equipe',
    participants: 2,
    ...overrides,
  };
}

describe('BookingStore.restore (undo)', () => {
  beforeEach(() => localStorage.setItem(STORAGE_KEY, JSON.stringify([booking()])));
  afterEach(() => localStorage.removeItem(STORAGE_KEY));

  it('refuses to undo a cancellation when the slot was booked in the meantime', () => {
    const store = TestBed.inject(BookingStore);
    const removed = store.cancel('b1');
    expect(removed).not.toBeNull();
    store.add({ ...booking(), title: 'Outra reunião' });

    expect(store.restore(removed as Booking)).toBe(false);
    expect(store.bookings().filter((b) => b.start === `${DAY}T10:00`)).toHaveLength(1);
  });

  it('restores the booking when the slot is still free', () => {
    const store = TestBed.inject(BookingStore);
    const removed = store.cancel('b1');
    expect(store.restore(removed as Booking)).toBe(true);
    expect(store.bookings().map((b) => b.id)).toEqual(['b1']);
  });
});

describe('parseBookings (tampered storage)', () => {
  it('drops records that break the schedule rules or overlap an earlier one', () => {
    const raw = JSON.stringify([
      booking({ id: 'ok' }),
      booking({ id: 'off-grid', start: `${DAY}T12:10`, end: `${DAY}T13:10` }),
      booking({ id: 'night', start: `${DAY}T20:00`, end: `${DAY}T21:00` }),
      booking({ id: 'overlap', start: `${DAY}T10:30`, end: `${DAY}T11:30` }),
    ]);
    expect(parseBookings(raw).map((b) => b.id)).toEqual(['ok']);
  });
});
