import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { Booking } from '../domain/booking';
import { occupancyReport } from '../domain/occupancy';
import { ROOMS, RoomId, findRoom } from '../domain/rooms';
import { addDays, formatHM, fromISODate, WEEK_DAYS, WEEK_MINUTES } from '../domain/time';
import { TranslationService } from '../i18n';

@Component({
  selector: 'app-occupancy-report',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './occupancy-report.html',
  styleUrl: './occupancy-report.css',
})
export class OccupancyReport {
  protected readonly i18n = inject(TranslationService);
  protected readonly weekDays = WEEK_DAYS;
  protected readonly businessHours = WEEK_MINUTES / 60;

  readonly bookings = input<Booking[]>([]);
  readonly weekStart = input.required<Date>();
  readonly roomIds = input<readonly RoomId[]>(ROOMS.map((r) => r.id));
  readonly weekStartChange = output<Date>();

  protected readonly report = computed(() =>
    occupancyReport(this.bookings(), this.roomIds(), this.weekStart()),
  );

  protected readonly isEmpty = computed(() => this.report().totalMinutes === 0);

  protected roomName(roomId: RoomId): string {
    const room = findRoom(roomId);
    return room ? this.i18n.t(room.nameKey) : roomId;
  }

  protected accent(roomId: RoomId): string {
    return findRoom(roomId)?.accent ?? '#38bdf8';
  }

  protected busiestDayLabel(): string {
    const day = this.report().busiestDay;
    return day ? this.i18n.formatDate(fromISODate(day.date)) : '—';
  }

  protected peakLabel(): string {
    const peak = this.report().peakTime;
    return peak ? formatHM(peak.startMin) : '—';
  }

  protected formatHM = formatHM;

  prevWeek(): void {
    this.weekStartChange.emit(addDays(this.weekStart(), -7));
  }

  nextWeek(): void {
    this.weekStartChange.emit(addDays(this.weekStart(), 7));
  }
}
