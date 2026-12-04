import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { BookingForm } from '../booking-form/booking-form';
import { TranslationService } from '../i18n';

@Component({
  selector: 'app-new-booking',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BookingForm],
  template: ` <app-booking-form [prefill]="prefill()"></app-booking-form> `,
})
export class NewBooking {
  protected readonly i18n = inject(TranslationService);
  private readonly route = inject(ActivatedRoute);

  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  protected readonly prefill = computed(() => {
    const p = this.params();
    return {
      date: p.get('date') ?? undefined,
      start: p.get('start') ?? undefined,
      roomId: p.get('room') ?? undefined,
    };
  });
}
