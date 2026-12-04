import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { Booking } from '../domain/booking';
import { findRoom, RoomId } from '../domain/rooms';
import {
  SLOT_MINUTES,
  formatHM,
  isSameDay,
  isToday,
  minutesOfDay,
  slotStarts,
  toISODate,
  weekDays,
} from '../domain/time';
import { TranslationService } from '../i18n';

const SLOT_PX = 34;

@Component({
  selector: 'app-week-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './week-calendar.html',
  styleUrl: './week-calendar.css',
})
export class WeekCalendar {
  protected readonly i18n = inject(TranslationService);

  readonly weekStart = input.required<Date>();
  readonly roomId = input.required<RoomId>();
  readonly bookings = input<Booking[]>([]);
  readonly now = input<Date>(new Date());

  readonly slotSelected = output<{ date: string; start: string }>();
  readonly bookingSelected = output<Booking>();

  protected readonly slots = slotStarts();
  protected readonly slotPx = SLOT_PX;
  protected readonly days = computed(() => weekDays(this.weekStart()));
  protected readonly room = computed(() => findRoom(this.roomId()));
  protected readonly selectedDay = signal(0);

  private readonly grid = viewChild<ElementRef<HTMLElement>>('grid');

  constructor() {
    // On phones only one day is visible: start on today when it is in the shown week.
    effect(() => {
      const todayIndex = this.days().findIndex((day) => isToday(day, untracked(this.now)));
      this.selectedDay.set(Math.max(0, todayIndex));
    });
    effect(() => {
      this.weekStart();
      this.roomId();
      queueMicrotask(() => this.scrollToCurrent());
    });
  }

  formatHM = formatHM;
  toISODate = toISODate;

  protected isToday(date: Date): boolean {
    return isToday(date, this.now());
  }

  protected isPastSlot(date: Date, minutes: number): boolean {
    const slot = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      Math.floor(minutes / 60),
      minutes % 60,
    );
    return slot.getTime() < this.now().getTime();
  }

  protected bookingsForDay(date: Date): Booking[] {
    return this.bookings()
      .filter((b) => b.roomId === this.roomId() && isSameDay(new Date(Date.parse(b.start)), date))
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  }

  /** Grid rows covered by the booking (row 1 is the day header). */
  protected blockRows(booking: Booking): string {
    const start = minutesOfDay(new Date(Date.parse(booking.start)));
    const end = minutesOfDay(new Date(Date.parse(booking.end)));
    const firstRow = (start - this.slots[0]) / SLOT_MINUTES + 2;
    return `${firstRow} / span ${Math.max(1, (end - start) / SLOT_MINUTES)}`;
  }

  protected isPastBooking(booking: Booking): boolean {
    return Date.parse(booking.end) <= this.now().getTime();
  }

  protected time(iso: string): string {
    return this.i18n.formatTime(new Date(Date.parse(iso)));
  }

  protected accent(): string {
    return this.room()?.accent ?? '#38bdf8';
  }

  protected roomName(): string {
    const room = this.room();
    return room ? this.i18n.t(room.nameKey) : '';
  }

  protected bookingAria(booking: Booking): string {
    return this.i18n.t('calendar.bookingAria', {
      title: booking.title,
      start: this.i18n.formatTime(new Date(Date.parse(booking.start))),
      end: this.i18n.formatTime(new Date(Date.parse(booking.end))),
      room: this.roomName(),
    });
  }

  protected slotAria(date: Date, minutes: number): string {
    return `${this.i18n.formatDate(date)} ${formatHM(minutes)} ${this.roomName()}`.trim();
  }

  pickSlot(date: Date, minutes: number): void {
    if (this.isPastSlot(date, minutes)) return;
    this.slotSelected.emit({ date: toISODate(date), start: formatHM(minutes) });
  }

  openBooking(booking: Booking): void {
    this.bookingSelected.emit(booking);
  }

  /** Scroll the grid to current time (or 08:00) on open. */
  scrollToCurrent(): void {
    const el = this.grid()?.nativeElement;
    if (!el) return;
    const now = this.now();
    const minutes = minutesOfDay(now);
    const targetMin = Math.max(this.slots[0], minutes);
    const slotIndex = Math.max(0, Math.floor((targetMin - this.slots[0]) / SLOT_MINUTES));
    const top = slotIndex * SLOT_PX;
    el.scrollTo?.({ top: Math.max(0, top - el.clientHeight / 3) });
  }
}
