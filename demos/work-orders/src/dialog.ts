// Accessible in-page dialog. No alert/confirm/prompt. role=dialog aria-modal, focus trap, Esc, restore focus. No innerHTML.

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export class Dialog {
  private readonly backdrop: HTMLDivElement;
  private readonly dialogEl: HTMLDivElement;
  private previouslyFocused: HTMLElement | null = null;
  private readonly titleId = `dlg-title-${Math.floor(Math.random() * 1e9)}`;
  private readonly onClose: () => void;

  constructor(title: string, body: HTMLElement, actions: HTMLElement[], onClose: () => void) {
    this.onClose = onClose;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'dialog-backdrop';
    this.dialogEl = document.createElement('div');
    this.dialogEl.className = 'dialog';
    this.dialogEl.setAttribute('role', 'dialog');
    this.dialogEl.setAttribute('aria-modal', 'true');
    this.dialogEl.setAttribute('aria-labelledby', this.titleId);
    this.dialogEl.tabIndex = -1;

    const header = document.createElement('h2');
    header.id = this.titleId;
    header.textContent = title;

    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'dialog-body';
    bodyWrap.append(body);

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'dialog-actions';
    actionsWrap.append(...actions);

    this.dialogEl.append(header, bodyWrap, actionsWrap);
    this.backdrop.append(this.dialogEl);

    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
    this.dialogEl.addEventListener('keydown', (e) => this.onKeydown(e));
  }

  open(): void {
    this.previouslyFocused = (document.activeElement as HTMLElement) ?? null;
    document.body.append(this.backdrop);
    queueMicrotask(() => this.focusFirst());
  }

  close(): void {
    this.backdrop.remove();
    this.previouslyFocused?.focus?.();
    this.onClose();
  }

  private focusFirst(): void {
    const focusable = Array.from(this.dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE));
    (focusable[0] ?? this.dialogEl).focus();
  }

  private onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(this.dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null || el === this.dialogEl,
    );
    if (focusable.length === 0) {
      event.preventDefault();
      this.dialogEl.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (event.shiftKey && (active === first || active === this.dialogEl)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
