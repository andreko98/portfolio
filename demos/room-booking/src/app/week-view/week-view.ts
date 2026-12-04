import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { BookingStore } from '../booking-store';
import { Booking } from '../domain/booking';
import { RoomId } from '../domain/rooms';
import { addDays, startOfWeek } from '../domain/time';
import { TranslationService } from '../i18n';
import { WeekCalendar } from '../week-calendar/week-calendar';
import { RoomFilter } from '../ui/room-filter';

@Component({
  selector: 'app-week-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WeekCalendar, RoomFilter],
  styles: `
    .week-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 12px;
    }
    .week-nav {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .week-label {
      margin: 0 0 0 6px;
      font-family: var(--font-mono);
      font-size: 0.85rem;
      color: var(--muted);
    }
    @media (max-width: 480px) {
      .week-label {
        font-size: 0.75rem;
      }
    }
    .btn.icon {
      min-width: 40px;
      padding-inline: 0;
      font-size: 1.1rem;
    }
  `,
  template: `
    <div class="week-toolbar">
      <div class="week-nav" role="group" [attr.aria-label]="i18n.t('week.prev')">
        <button
          type="button"
          class="btn icon"
          (click)="prevWeek()"
          [attr.aria-label]="i18n.t('week.prev')"
        >
          ‹
        </button>
        <button type="button" class="btn" (click)="today()">{{ i18n.t('week.today') }}</button>
        <button
          type="button"
          class="btn icon"
          (click)="nextWeek()"
          [attr.aria-label]="i18n.t('week.next')"
        >
          ›
        </button>
        <p class="week-label" aria-live="polite">{{ weekLabel() }}</p>
      </div>
      <app-room-filter [value]="roomId()" (valueChange)="roomId.set($event)"></app-room-filter>
    </div>
    <app-week-calendar
      [weekStart]="weekStart()"
      [roomId]="roomId()"
      [bookings]="bookings()"
      [now]="store.now()"
      (slotSelected)="onSlot($event)"
      (bookingSelected)="onBooking($event)"
    ></app-week-calendar>
    @if (selectedBooking(); as booking) {
      <p class="selected" role="status">{{ booking.title }}</p>
    }
  `,
})
export class WeekView {
  protected readonly i18n = inject(TranslationService);
  protected readonly store = inject(BookingStore);
  private readonly router = inject(Router);

  protected readonly weekStart = signal<Date>(initialWeekStart(new Date()));
  protected readonly roomId = signal<RoomId>('aurora'); // default Sala Aurora
  protected readonly bookings = computed(() => this.store.bookings());
  protected readonly selectedBooking = signal<Booking | null>(null);
  protected readonly weekLabel = computed(() => {
    const start = this.weekStart();
    return `${this.i18n.formatDateShort(start)} – ${this.i18n.formatDateShort(addDays(start, 4))}`;
  });

  prevWeek(): void {
    this.weekStart.update((d) => addDays(d, -7));
  }

  nextWeek(): void {
    this.weekStart.update((d) => addDays(d, 7));
  }

  today(): void {
    this.weekStart.set(initialWeekStart(new Date()));
  }

  onSlot(slot: { date: string; start: string }): void {
    void this.router.navigate(['/nova'], {
      queryParams: { date: slot.date, start: slot.start, room: this.roomId() },
    });
  }

  onBooking(booking: Booking): void {
    this.selectedBooking.set(booking);
    void this.router.navigate(['/reservas']);
  }
}

/** Weekend -> next Monday. */
function initialWeekStart(now: Date): Date {
  const day = now.getDay();
  const monday = startOfWeek(now);
  return day === 0 || day === 6 ? addDays(monday, 7) : monday;
}
