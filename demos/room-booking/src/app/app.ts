import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { BookingStore } from './booking-store';
import { TranslationService } from './i18n';
import { ToastService } from './toast';
import { Dialog } from './ui/dialog';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Dialog],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly i18n = inject(TranslationService);
  protected readonly store = inject(BookingStore);
  protected readonly toast = inject(ToastService);

  protected readonly restoreOpen = signal(false);

  openRestore(): void {
    this.restoreOpen.set(true);
  }

  closeRestore(): void {
    this.restoreOpen.set(false);
  }

  confirmRestore(): void {
    this.store.restoreSample(this.store.now());
    this.restoreOpen.set(false);
    this.toast.show(this.i18n.t('toast.restored'));
  }
}
