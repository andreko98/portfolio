import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { canCancel } from '../domain/booking';
import { Booking } from '../domain/booking';
import { findRoom, ROOMS, RoomId } from '../domain/rooms';
import { TranslationService } from '../i18n';
import { Dialog } from '../ui/dialog';

@Component({
  selector: 'app-booking-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog],
  templateUrl: './booking-list.html',
  styleUrl: './booking-list.css',
})
export class BookingList {
  protected readonly i18n = inject(TranslationService);
  protected readonly rooms = ROOMS;

  readonly bookings = input<Booking[]>([]);
  readonly now = input<Date>(new Date());
  readonly cancelled = output<string>();

  protected readonly search = signal('');
  protected readonly roomFilter = signal<'all' | RoomId>('all');
  protected readonly cancelTarget = signal<Booking | null>(null);

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const room = this.roomFilter();
    return this.bookings()
      .filter((b) => {
        if (Date.parse(b.start) < this.now().getTime()) return false; // upcoming only
        if (room !== 'all' && b.roomId !== room) return false;
        if (!query) return true;
        return b.title.toLowerCase().includes(query) || b.owner.toLowerCase().includes(query);
      })
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.id.localeCompare(b.id)); // deterministic
  });

  protected formatStart(booking: Booking): string {
    return this.i18n.formatDateTime(new Date(Date.parse(booking.start)));
  }

  protected formatEnd(booking: Booking): string {
    return this.i18n.formatTime(new Date(Date.parse(booking.end)));
  }

  protected canCancelBooking(booking: Booking): boolean {
    return canCancel(booking, this.now());
  }

  protected roomName(roomId: RoomId): string {
    const room = findRoom(roomId);
    return room ? this.i18n.t(room.nameKey) : roomId;
  }

  protected accent(roomId: RoomId): string {
    return findRoom(roomId)?.accent ?? '#38bdf8';
  }

  protected requestCancel(booking: Booking, event?: Event): void {
    event?.stopPropagation();
    if (!this.canCancelBooking(booking)) return;
    this.cancelTarget.set(booking);
  }

  protected confirmCancel(): void {
    const booking = this.cancelTarget();
    this.cancelTarget.set(null);
    if (booking) this.cancelled.emit(booking.id);
  }

  protected closeDialog(): void {
    this.cancelTarget.set(null);
  }

  protected setSearch(value: string): void {
    this.search.set(value);
  }

  protected setRoom(value: string): void {
    this.roomFilter.set(value === 'all' ? 'all' : (value as RoomId));
  }
}
