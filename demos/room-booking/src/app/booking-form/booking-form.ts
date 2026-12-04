import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { BookingStore } from '../booking-store';
import { BookingInput, validateBooking } from '../domain/booking';
import { ROOMS, RoomId, roomCapacity } from '../domain/rooms';
import {
  BUSINESS_END_MIN,
  MAX_DURATION_MIN,
  OWNER_MAX,
  OWNER_MIN,
  SLOT_MINUTES,
  TITLE_MAX,
  TITLE_MIN,
  formatHM,
  minutesOfDay,
  toISODate,
  toLocalISO,
} from '../domain/time';
import { TranslationService } from '../i18n';
import { ToastService } from '../toast';

interface Prefill {
  readonly date?: string;
  readonly start?: string;
  readonly roomId?: string;
}

interface BookingFormGroup {
  roomId: FormControl<RoomId>;
  date: FormControl<string>;
  start: FormControl<string>;
  end: FormControl<string>;
  title: FormControl<string>;
  owner: FormControl<string>;
  participants: FormControl<number>;
}

interface FormValue {
  readonly roomId?: string;
  readonly date?: string;
  readonly start?: string;
  readonly end?: string;
  readonly title?: string;
  readonly owner?: string;
  readonly participants?: number;
}

/** A new booking picked from the calendar starts with one hour. */
const DEFAULT_DURATION_MIN = 60;

@Component({
  selector: 'app-booking-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './booking-form.html',
  styleUrl: './booking-form.css',
})
export class BookingForm {
  protected readonly i18n = inject(TranslationService);
  private readonly store = inject(BookingStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly prefill = input<Prefill | null>(null);
  readonly submitted = output<void>();
  readonly cancelled = output<void>();

  protected readonly rooms = ROOMS;
  protected readonly titleMin = TITLE_MIN;
  protected readonly titleMax = TITLE_MAX;
  protected readonly ownerMin = OWNER_MIN;
  protected readonly ownerMax = OWNER_MAX;
  protected readonly slotMinutes = SLOT_MINUTES;
  protected readonly maxDurationMin = MAX_DURATION_MIN;

  protected readonly submitAttempted = signal(false);

  readonly form = new FormGroup<BookingFormGroup>({
    roomId: new FormControl<RoomId>('aurora', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    date: new FormControl(toISODate(new Date()), {
      nonNullable: true,
      validators: [Validators.required],
    }),
    start: new FormControl('09:00', { nonNullable: true, validators: [Validators.required] }),
    end: new FormControl('10:00', { nonNullable: true, validators: [Validators.required] }),
    title: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(TITLE_MIN),
        Validators.maxLength(TITLE_MAX),
      ],
    }),
    owner: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(OWNER_MIN),
        Validators.maxLength(OWNER_MAX),
      ],
    }),
    participants: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly capacity = computed(() => roomCapacity(this.formValue().roomId ?? 'aurora'));

  /** Live validation (duration + conflict) before saving. */
  protected readonly live = computed(() =>
    validateBooking(this.toInput(this.formValue()), this.store.currentStored(), this.store.now()),
  );

  protected readonly liveOk = computed(() => this.live().ok);
  protected readonly conflictParams = computed(() => {
    const conflict = this.live().conflictWith;
    if (!conflict) return { conflictTitle: '', conflictStart: '', conflictEnd: '' };
    const start = new Date(Date.parse(conflict.start));
    const end = new Date(Date.parse(conflict.end));
    return {
      conflictTitle: conflict.title,
      conflictStart: formatHM(minutesOfDay(start)),
      conflictEnd: formatHM(minutesOfDay(end)),
    };
  });

  private readonly formEvents = toSignal(this.form.events, { initialValue: null });
  protected readonly anyTouched = computed(() => {
    this.formEvents();
    return Object.values(this.form.controls).some((c) => c.touched);
  });
  protected readonly showErrors = computed(() => this.submitAttempted() || this.anyTouched());

  protected readonly errors = computed(() => {
    if (!this.showErrors()) return [] as string[];
    return this.live().errors.map((code) =>
      this.i18n.error(code, { ...this.conflictParams(), n: this.capacity() }),
    );
  });

  constructor() {
    // Inputs are not set yet in the constructor; apply the prefill whenever it arrives or changes.
    effect(() => {
      const data = this.prefill();
      untracked(() => this.applyPrefill(data));
    });
  }

  private applyPrefill(data: Prefill | null): void {
    if (data?.roomId && ROOMS.some((r) => r.id === data.roomId))
      this.form.controls.roomId.setValue(data.roomId as RoomId);
    if (data?.date) this.form.controls.date.setValue(data.date);
    if (data?.start) {
      this.form.controls.start.setValue(data.start);
      this.form.controls.end.setValue(defaultEnd(data.start));
    }
  }

  protected roomName(): string {
    const room = ROOMS.find((r) => r.id === this.form.controls.roomId.value);
    return room ? this.i18n.t(room.nameKey) : '';
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.submitAttempted.set(true);
    this.form.markAllAsTouched();
    this.store.refreshNow(); // 'Agora' atualizado no submit

    if (this.form.invalid) return;

    const input = this.toInput(this.form.getRawValue());
    // Re-check conflict against current storage (multi-tab safe).
    const result = validateBooking(input, this.store.currentStored(), this.store.now());
    if (!result.ok || !result.start || !result.end) return;

    this.store.add({
      roomId: input.roomId as RoomId,
      start: toLocalISO(result.start),
      end: toLocalISO(result.end),
      title: input.title.trim(),
      owner: input.owner.trim(),
      participants: input.participants,
    });
    this.toast.show(this.i18n.t('toast.created'));
    this.submitted.emit();
    void this.router.navigate(['/']);
  }

  protected onCancel(): void {
    this.cancelled.emit();
    void this.router.navigate(['/']);
  }

  private toInput(value: FormValue): BookingInput {
    return {
      roomId: value.roomId ?? 'aurora',
      date: value.date ?? '',
      start: value.start ?? '',
      end: value.end ?? '',
      title: value.title ?? '',
      owner: value.owner ?? '',
      participants: value.participants ?? 1,
    };
  }
}

/** One hour after the start, without passing the end of business hours. */
function defaultEnd(start: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(start);
  if (!match) return start;
  const startMin = Number(match[1]) * 60 + Number(match[2]);
  return formatHM(Math.min(startMin + DEFAULT_DURATION_MIN, BUSINESS_END_MIN));
}
