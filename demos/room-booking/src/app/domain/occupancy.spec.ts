import { describe, expect, it } from 'vitest';

import { Booking } from './booking';
import { occupancyReport } from './occupancy';
//

const WEEK_START = new Date(2026, 0, 5); // Monday

function booking(overrides: Partial<Booking>): Booking {
  return {
    id: Math.random().toString(36).slice(2),
    roomId: 'aurora',
    start: '2026-01-05T09:00',
    end: '2026-01-05T10:00',
    title: 'X',
    owner: 'Y',
    participants: 1,
    ...overrides,
  };
}

describe('occupancyReport', () => {
  it('percent = reserved / (5 * 11h) per room', () => {
    // 60 min on Monday + 60 min on Tuesday = 120 min => 120/3300
    const bookings = [
      booking({ start: '2026-01-05T09:00', end: '2026-01-05T10:00' }),
      booking({ start: '2026-01-06T09:00', end: '2026-01-06T10:00' }),
    ];
    const report = occupancyReport(bookings, ['aurora'], WEEK_START);
    const room = report.rooms.find((r) => r.roomId === 'aurora');
    expect(room?.minutes).toBe(120);
    expect(room?.percent).toBe(3.6); // 120 / 3300 * 100 rounded to 1dp
    expect(report.totalHours).toBe(2);
  });

  it('ignores bookings outside the week + other rooms', () => {
    const bookings = [
      booking({ start: '2026-01-12T09:00', end: '2026-01-12T10:00' }), // next week
      booking({ roomId: 'orion', start: '2026-01-05T09:00', end: '2026-01-05T10:00' }),
    ];
    const report = occupancyReport(bookings, ['aurora'], WEEK_START);
    expect(report.rooms.find((r) => r.roomId === 'aurora')?.minutes).toBe(0);
    expect(report.totalMinutes).toBe(0);
  });

  it('busiest day + deterministic tie-break (first day)', () => {
    const bookings = [
      booking({ start: '2026-01-05T09:00', end: '2026-01-05T10:00' }), // Mon 60
      booking({ start: '2026-01-06T09:00', end: '2026-01-06T10:00' }), // Tue 60
    ];
    const report = occupancyReport(bookings, ['aurora'], WEEK_START);
    expect(report.busiestDay?.date).toBe('2026-01-05'); // tie -> first day
  });

  it('peak time + deterministic', () => {
    const bookings = [booking({ start: '2026-01-05T10:00', end: '2026-01-05T11:00' })];
    const report = occupancyReport(bookings, ['aurora'], WEEK_START);
    expect(report.peakTime?.startMin).toBe(10 * 60);
  });

  it('peak time counts every slot a booking covers, not only its start', () => {
    const bookings = [
      booking({ roomId: 'aurora', start: '2026-01-05T08:00', end: '2026-01-05T12:00' }),
      booking({ roomId: 'orion', start: '2026-01-05T11:00', end: '2026-01-05T12:00' }),
    ];
    const report = occupancyReport(bookings, ['aurora', 'orion'], WEEK_START);
    expect(report.peakTime?.startMin).toBe(11 * 60);
  });

  it('empty state', () => {
    const report = occupancyReport([], ['aurora'], WEEK_START);
    expect(report.totalMinutes).toBe(0);
    expect(report.busiestDay).toBeNull();
    expect(report.peakTime).toBeNull();
  });
});
