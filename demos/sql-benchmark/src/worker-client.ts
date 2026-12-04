// Owns the Web Worker. Cancelling means terminating it: sql.js cannot interrupt a running query,
// and the WebAssembly heap only shrinks when the worker goes away.

import type { WorkerRequest, WorkerResponse } from './domain/protocol';

export class WorkerClient {
  private worker: Worker;

  constructor(private readonly onMessage: (message: WorkerResponse) => void) {
    this.worker = this.spawn();
  }

  send(request: WorkerRequest): void {
    this.worker.postMessage(request);
  }

  restart(): void {
    this.worker.terminate();
    this.worker = this.spawn();
  }

  private spawn(): Worker {
    const worker = new Worker(new URL('./db.worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) =>
      this.onMessage(event.data),
    );
    worker.addEventListener('error', (event) =>
      this.onMessage({ type: 'error', message: event.message || 'worker failed to load' }),
    );
    worker.addEventListener('messageerror', () =>
      this.onMessage({ type: 'error', message: 'unreadable worker message' }),
    );
    return worker;
  }
}
