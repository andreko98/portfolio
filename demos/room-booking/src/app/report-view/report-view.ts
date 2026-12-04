import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { BookingStore } from '../booking-store';
import { OccupancyReport } from '../occupancy-report/occupancy-report';
import { ROOMS } from '../domain/rooms';
import { addDays, startOfWeek } from '../domain/time';
import { TranslationService } from '../i18n';

@Component({
  selector: 'app-report-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OccupancyReport],
  template: `
    <app-occupancy-report
      [bookings]="store.bookings()"
      [weekStart]="weekStart()"
      [roomIds]="roomIds"
      (weekStartChange)="weekStart.set($event)"
    ></app-occupancy-report>
  `,
})
export class ReportView {
  protected readonly i18n = inject(TranslationService);
  protected readonly store = inject(BookingStore);
  protected readonly roomIds = ROOMS.map((r) => r.id);
  protected readonly weekStart = signal<Date>(initialWeekStart(new Date()));
}

function initialWeekStart(now: Date): Date {
  const day = now.getDay();
  const monday = startOfWeek(now);
  return day === 0 || day === 6 ? addDays(monday, 7) : monday;
}
