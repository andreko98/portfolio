// Pure occupancy reporting. No Angular.

import { Booking, bookingMinutes } from './booking';
import { RoomId } from './rooms';
import {
  SLOT_MINUTES,
  WEEK_MINUTES,
  isSameDay,
  isBusinessDay,
  minutesOfDay,
  toISODate,
  weekDays,
} from './time';

export interface RoomOccupancy {
  readonly roomId: RoomId;
  readonly minutes: number;
  readonly percent: number; // 0..100 vs WEEK_MINUTES
  readonly hours: number;
}

export interface OccupancyReport {
  readonly weekStart: string; // ISO date
  readonly rooms: readonly RoomOccupancy[];
  readonly totalMinutes: number;
  readonly totalHours: number;
  readonly busiestDay: { readonly date: string; readonly minutes: number } | null;
  readonly peakTime: { readonly startMin: number; readonly minutes: number } | null;
  readonly businessMinutesPerRoom: number;
}

function bookingsForRoomInWeek(
  bookings: readonly Booking[],
  roomId: RoomId,
  days: readonly Date[],
): Booking[] {
  return bookings.filter((booking) => {
    if (booking.roomId !== roomId) return false;
    const start = new Date(Date.parse(booking.start));
    return days.some((day) => isSameDay(start, day)) && isBusinessDay(start);
  });
}

export function roomOccupancy(
  bookings: readonly Booking[],
  roomId: RoomId,
  days: readonly Date[],
): RoomOccupancy {
  const reserved = bookingsForRoomInWeek(bookings, roomId, days).reduce(
    (sum, b) => sum + bookingMinutes(b),
    0,
  );
  return {
    roomId,
    minutes: reserved,
    percent: WEEK_MINUTES > 0 ? Math.round((reserved / WEEK_MINUTES) * 100 * 10) / 10 : 0,
    hours: Math.round((reserved / 60) * 100) / 100,
  };
}

/** Occupancy per room for the selected week + totals + busiest day + peak time. */
export function occupancyReport(
  bookings: readonly Booking[],
  roomIds: readonly RoomId[],
  weekStart: Date,
): OccupancyReport {
  const days = weekDays(weekStart);
  const weekBookings = bookings.filter((booking) => {
    const start = new Date(Date.parse(booking.start));
    return days.some((day) => isSameDay(start, day));
  });

  const rooms = roomIds.map((id) => roomOccupancy(bookings, id, days));
  const totalMinutes = rooms.reduce((sum, r) => sum + r.minutes, 0);

  // Busiest day: sum of minutes across rooms per business day.
  let busiestDay: { date: string; minutes: number } | null = null;
  for (const day of days) {
    const minutes = weekBookings
      .filter((b) => isSameDay(new Date(Date.parse(b.start)), day))
      .reduce((sum, b) => sum + bookingMinutes(b), 0);
    if (minutes > 0 && (!busiestDay || minutes > busiestDay.minutes)) {
      busiestDay = { date: toISODate(day), minutes };
    }
  }

  // Peak time: 30-min slot with the most reserved minutes across rooms, counting every slot covered.
  const slotMinutes = new Map<number, number>();
  for (const booking of weekBookings) {
    const startMin = minutesOfDay(new Date(Date.parse(booking.start)));
    const endMin = startMin + bookingMinutes(booking);
    for (let slot = startMin; slot < endMin; slot += SLOT_MINUTES) {
      slotMinutes.set(slot, (slotMinutes.get(slot) ?? 0) + SLOT_MINUTES);
    }
  }
  let peakTime: { startMin: number; minutes: number } | null = null;
  for (const [startMin, minutes] of [...slotMinutes.entries()].sort((a, b) => a[0] - b[0])) {
    if (!peakTime || minutes > peakTime.minutes) peakTime = { startMin, minutes };
  }

  return {
    weekStart: toISODate(weekStart),
    rooms,
    totalMinutes,
    totalHours: Math.round((totalMinutes / 60) * 100) / 100,
    busiestDay,
    peakTime,
    businessMinutesPerRoom: WEEK_MINUTES,
  };
}
