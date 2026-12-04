import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="dialog-backdrop" (click)="onBackdrop($event)">
        <div
          class="dialog"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
          tabindex="-1"
          #dialogEl
          (keydown)="onKeydown($event)"
        >
          <header class="dialog-header">
            <h2 [id]="titleId">{{ title() }}</h2>
          </header>
          <div class="dialog-body"><ng-content /></div>
          <div class="dialog-actions"><ng-content select="[dialogActions]" /></div>
        </div>
      </div>
    }
  `,
  styleUrl: './dialog.css',
})
export class Dialog {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly closed = output<void>();

  readonly titleId = `dialog-title-${Math.floor(Math.random() * 1e9)}`;
  private readonly dialogEl = viewChild<ElementRef<HTMLElement>>('dialogEl');
  private readonly injector = inject(Injector);
  private previouslyFocused: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (this.open()) {
        this.previouslyFocused = (globalThis.document?.activeElement as HTMLElement) ?? null;
        queueMicrotask(() => this.focusFirst());
      } else if (this.previouslyFocused) {
        // Closed by Esc, backdrop or a confirm button: give focus back once the page re-renders.
        const target = this.previouslyFocused;
        this.previouslyFocused = null;
        afterNextRender(() => restoreFocus(target), { injector: this.injector });
      }
    });
  }

  close(): void {
    this.closed.emit();
  }

  onBackdrop(event: Event): void {
    if (event.target === event.currentTarget) this.close();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key !== 'Tab') return;
    const container = this.dialogEl()?.nativeElement;
    if (!container) return;
    const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null || el === container,
    );
    if (focusable.length === 0) {
      event.preventDefault();
      container.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = globalThis.document?.activeElement as HTMLElement | null;
    if (event.shiftKey && (active === first || active === container)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private focusFirst(): void {
    const container = this.dialogEl()?.nativeElement;
    if (!container) return;
    const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
    (focusable[0] ?? container).focus();
  }
}

/** The opener may be gone (e.g. the cancelled booking's button); fall back to the main region. */
function restoreFocus(target: HTMLElement): void {
  const doc = globalThis.document;
  const usable = target.isConnected && target !== doc?.body;
  (usable ? target : doc?.getElementById('main'))?.focus();
}
