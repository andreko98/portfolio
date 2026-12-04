import { Injectable, signal } from '@angular/core';

export interface Toast {
  readonly id: number;
  readonly message: string;
  readonly undoLabel?: string;
  readonly onUndo?: () => void;
}

const TOAST_MS = 6000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  show(message: string, undoLabel?: string, onUndo?: () => void): void {
    const id = this.nextId;
    this.nextId += 1;
    this.toasts.update((list) => [...list, { id, message, undoLabel, onUndo }]);
    setTimeout(() => this.dismiss(id), TOAST_MS);
  }

  undo(id: number): void {
    const toast = this.toasts().find((t) => t.id === id);
    toast?.onUndo?.();
    this.dismiss(id);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
