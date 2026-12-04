/// <reference lib="webworker" />
// Owns the SQLite database; the page only exchanges typed messages with it.
import initSqlJs, { type Database } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

import { generateData } from './domain/data-gen';
import { DEFAULT_SEED } from './domain/prng';
import type { WorkerRequest, WorkerResponse } from './domain/protocol';
import { buildDatabase, runConsole, runScenario } from './engine';

const scope = self as unknown as DedicatedWorkerGlobalScope;
const sqlReady = initSqlJs({ locateFile: () => wasmUrl });

let db: Database | null = null;
let volume = 0;

function post(message: WorkerResponse): void {
  scope.postMessage(message);
}

async function handle(request: WorkerRequest): Promise<void> {
  const SQL = await sqlReady;
  if (request.type === 'generate') {
    const start = performance.now();
    db?.close();
    db = null;
    const data = generateData(DEFAULT_SEED, request.volume);
    db = buildDatabase(SQL, data, (pct) => post({ type: 'progress', pct }));
    volume = request.volume;
    post({
      type: 'generated',
      volume,
      ms: performance.now() - start,
      counts: {
        customers: data.customers.length,
        technicians: data.technicians.length,
        orders: data.orders.length,
      },
    });
    return;
  }

  if (!db) throw new Error('database not ready');
  if (request.type === 'run') {
    for (const id of request.ids) {
      post({ type: 'scenarioStarted', id });
      post({ type: 'scenarioResult', result: runScenario(db, id, volume) });
    }
    post({ type: 'runDone' });
    return;
  }
  post({ type: 'consoleResult', result: runConsole(db, request.sql) });
}

scope.onmessage = (event: MessageEvent<WorkerRequest>): void => {
  handle(event.data).catch((error: unknown) => {
    post({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  });
};
