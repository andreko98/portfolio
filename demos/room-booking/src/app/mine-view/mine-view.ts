import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BookingStore } from '../booking-store';
import { BookingList } from '../booking-list/booking-list';
import { TranslationService } from '../i18n';
import { ToastService } from '../toast';

@Component({
  selector: 'app-mine-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BookingList],
  template: `
    <app-booking-list
      [bookings]="store.bookings()"
      [now]="store.now()"
      (cancelled)="onCancelled($event)"
    ></app-booking-list>
  `,
})
export class MineView {
  protected readonly i18n = inject(TranslationService);
  protected readonly store = inject(BookingStore);
  private readonly toast = inject(ToastService);

  onCancelled(id: string): void {
    const removed = this.store.cancel(id);
    if (!removed) return;
    this.toast.show(this.i18n.t('toast.cancelled'), this.i18n.t('toast.undo'), () => {
      if (!this.store.restore(removed)) this.toast.show(this.i18n.t('toast.undoConflict'));
    });
  }
}
