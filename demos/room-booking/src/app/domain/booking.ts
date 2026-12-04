// Booking domain types + pure validation. No Angular.

import { RoomId, roomCapacity } from './rooms';
import {
  BUSINESS_END_MIN,
  BUSINESS_START_MIN,
  MAX_DURATION_MIN,
  MIN_DURATION_MIN,
  OWNER_MAX,
  OWNER_MIN,
  PARTICIPANTS_MIN,
  SLOT_MINUTES,
  TITLE_MAX,
  TITLE_MIN,
  formatHM,
  fromISODate,
  isAligned,
  isBusinessDay,
  isSameDay,
  minutesOfDay,
  parseLocalISO,
  parseTimeHM,
  toISODate,
  toLocalISO,
} from './time';

export type BookingErrorCode =
  | 'INVALID_ROOM'
  | 'INVALID_DATE'
  | 'INVALID_TIME'
  | 'NOT_ALIGNED'
  | 'INVALID_DURATION'
  | 'NOT_SAME_DAY'
  | 'OUTSIDE_BUSINESS_HOURS'
  | 'IN_THE_PAST'
  | 'TITLE_INVALID'
  | 'OWNER_INVALID'
  | 'CAPACITY_EXCEEDED'
  | 'CONFLICT'
  | 'CANNOT_CANCEL_PAST';

export interface Booking {
  readonly id: string;
  readonly roomId: RoomId;
  readonly start: string; // local ISO `YYYY-MM-DDTHH:mm`
  readonly end: string; // local ISO `YYYY-MM-DDTHH:mm`
  readonly title: string;
  readonly owner: string;
  readonly participants: number;
}

export interface BookingInput {
  readonly roomId: string;
  readonly date: string; // `YYYY-MM-DD`
  readonly start: string; // `HH:mm`
  readonly end: string; // `HH:mm`
  readonly title: string;
  readonly owner: string;
  readonly participants: number;
}

export interface ValidationResult {
  readonly ok: boolean;
  readonly errors: readonly BookingErrorCode[];
  readonly conflictWith?: Booking;
  readonly start?: Date;
  readonly end?: Date;
}

/** Semi-open overlap [aStart,aEnd) vs [bStart,bEnd). */
export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function bookingsConflict(a: Booking, b: Booking): boolean {
  if (a.roomId !== b.roomId) return false;
  const aStart = Date.parse(a.start);
  const aEnd = Date.parse(a.end);
  const bStart = Date.parse(b.start);
  const bEnd = Date.parse(b.end);
  return overlaps(aStart, aEnd, bStart, bEnd);
}

export function findConflict(
  roomId: string,
  startMs: number,
  endMs: number,
  existing: readonly Booking[],
  ignoreId?: string,
): Booking | undefined {
  return existing.find(
    (booking) =>
      booking.roomId === roomId &&
      booking.id !== ignoreId &&
      overlaps(startMs, endMs, Date.parse(booking.start), Date.parse(booking.end)),
  );
}

export function conflictLabel(booking: Booking): string {
  const start = new Date(Date.parse(booking.start));
  const end = new Date(Date.parse(booking.end));
  return `${booking.title} ${formatHM(minutesOfDay(start))}–${formatHM(minutesOfDay(end))}`;
}

export function validateBooking(
  input: BookingInput,
  existing: readonly Booking[],
  now: Date,
  ignoreId?: string,
): ValidationResult {
  const errors = new Set<BookingErrorCode>();

  const roomCap = roomCapacity(input.roomId as RoomId);
  if (!roomCap || roomCap <= 0) errors.add('INVALID_ROOM');

  const title = input.title.trim();
  if (title.length < TITLE_MIN || title.length > TITLE_MAX) errors.add('TITLE_INVALID');

  const owner = input.owner.trim();
  if (owner.length < OWNER_MIN || owner.length > OWNER_MAX) errors.add('OWNER_INVALID');

  if (!Number.isFinite(input.participants) || input.participants < PARTICIPANTS_MIN) {
    errors.add('CAPACITY_EXCEEDED');
  } else if (roomCap > 0 && input.participants > roomCap) {
    errors.add('CAPACITY_EXCEEDED');
  }

  const day = fromISODate(input.date);
  // `new Date` rolls impossible dates over (31/02 -> 03/03); reject instead of saving another day.
  if (Number.isNaN(day.getTime()) || toISODate(day) !== input.date) {
    errors.add('INVALID_DATE');
  }

  const startMin = parseTimeHM(input.start);
  const endMin = parseTimeHM(input.end);
  if (startMin === null || endMin === null) {
    errors.add('INVALID_TIME');
  }

  if (
    !errors.has('INVALID_DATE') &&
    !errors.has('INVALID_TIME') &&
    startMin !== null &&
    endMin !== null
  ) {
    if (!isAligned(startMin) || !isAligned(endMin)) errors.add('NOT_ALIGNED');
    if (endMin <= startMin) errors.add('INVALID_DURATION');

    const duration = endMin - startMin;
    if (duration < MIN_DURATION_MIN || duration > MAX_DURATION_MIN) errors.add('INVALID_DURATION');

    const startDate = fromISODate(input.date, Math.floor(startMin / 60), startMin % 60);
    const endDate = fromISODate(input.date, Math.floor(endMin / 60), endMin % 60);
    if (!isSameDay(startDate, endDate)) errors.add('NOT_SAME_DAY'); // end must be same day

    // Business hours seg–sex 08:00–19:00 (end may equal 19:00).
    if (
      !isBusinessDay(startDate) ||
      startMin < BUSINESS_START_MIN ||
      startMin >= BUSINESS_END_MIN ||
      endMin > BUSINESS_END_MIN ||
      endMin <= BUSINESS_START_MIN
    ) {
      errors.add('OUTSIDE_BUSINESS_HOURS');
    }

    // Not in the past: start must not be before `now`.
    if (startDate.getTime() < now.getTime()) errors.add('IN_THE_PAST');

    if (!errors.has('INVALID_ROOM')) {
      const conflict = findConflict(
        input.roomId,
        startDate.getTime(),
        endDate.getTime(),
        existing,
        ignoreId,
      );
      if (conflict) {
        errors.add('CONFLICT');
        return {
          ok: false,
          errors: [...errors],
          conflictWith: conflict,
          start: startDate,
          end: endDate,
        };
      }
    }
    return { ok: errors.size === 0, errors: [...errors], start: startDate, end: endDate };
  }

  return { ok: false, errors: [...errors] };
}

/** A stored booking still follows the schedule rules (weekday, business hours, 30-min grid, one day). */
export function fitsSchedule(booking: Booking): boolean {
  const start = parseLocalISO(booking.start);
  const end = parseLocalISO(booking.end);
  if (!start || !end || !isSameDay(start, end) || !isBusinessDay(start)) return false;
  const startMin = minutesOfDay(start);
  const endMin = minutesOfDay(end);
  return (
    isAligned(startMin) &&
    isAligned(endMin) &&
    startMin >= BUSINESS_START_MIN &&
    endMin <= BUSINESS_END_MIN &&
    endMin > startMin
  );
}

/** Drops bookings that overlap an earlier one in the same room (keeps the first). */
export function withoutConflicts(bookings: readonly Booking[]): Booking[] {
  const kept: Booking[] = [];
  for (const booking of bookings) {
    if (!kept.some((other) => bookingsConflict(other, booking))) kept.push(booking);
  }
  return kept;
}

/** Cancellation allowed only for bookings that have not started yet (start > now). */
export function canCancel(booking: Booking, now: Date): boolean {
  return Date.parse(booking.start) > now.getTime();
}

export function bookingStart(booking: Booking): Date {
  return new Date(Date.parse(booking.start));
}

export function bookingEnd(booking: Booking): Date {
  return new Date(Date.parse(booking.end));
}

export function bookingMinutes(booking: Booking): number {
  return Math.max(0, Math.round((Date.parse(booking.end) - Date.parse(booking.start)) / 60000));
}

export { SLOT_MINUTES, toLocalISO, parseLocalISO };
