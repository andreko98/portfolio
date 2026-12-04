import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';

import { ROOMS, RoomId } from '../domain/rooms';
import { TranslationService } from '../i18n';

@Component({
  selector: 'app-room-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .room-filter {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.85rem;
      color: var(--muted);
    }
    select {
      width: auto;
      min-width: 11rem;
    }
  `,
  template: `
    <label class="room-filter">
      <span>{{ i18n.t('room.filter') }}</span>
      <select
        [value]="value()"
        (change)="onChange($event)"
        [attr.aria-label]="i18n.t('room.filter')"
      >
        @for (room of rooms; track room.id) {
          <option [value]="room.id">{{ i18n.t(room.nameKey) }}</option>
        }
      </select>
    </label>
  `,
})
export class RoomFilter {
  protected readonly i18n = inject(TranslationService);
  protected readonly rooms = ROOMS;

  readonly value = input.required<RoomId>();
  readonly valueChange = output<RoomId>();

  onChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (isRoom(value)) this.valueChange.emit(value);
  }
}

function isRoom(value: string): value is RoomId {
  return ROOMS.some((room) => room.id === value);
}
