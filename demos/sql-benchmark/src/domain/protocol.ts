// Typed messages between the UI and the worker (discriminated unions). No DOM.

import type { ScenarioId } from './scenarios';

export type CellValue = string | number | null;
export type Rows = CellValue[][];

export interface VariantResult {
  /** Rows returned by one execution (rows inserted for the write-cost scenario). */
  readonly rows: number;
  readonly p50: number;
  readonly p95: number;
  readonly min: number;
  /** Measured samples and executions per sample (fast queries are timed in batches). */
  readonly samples: number;
  readonly batch: number;
  readonly plan: readonly string[];
}

export interface WriteCostExtras {
  readonly createIndexMs: number;
  readonly sizeWithoutIndexesBytes: number;
  readonly sizeWithIndexesBytes: number;
}

export interface ScenarioResult {
  readonly id: ScenarioId;
  readonly before: VariantResult;
  readonly after: VariantResult;
  /** `speedup`: before / after (higher is better). `cost`: after / before (how much slower). */
  readonly kind: 'speedup' | 'cost';
  readonly factor: number;
  /** Both variants returned exactly the same result. */
  readonly identical: boolean;
  readonly writeCost?: WriteCostExtras;
}

export interface ConsoleResult {
  readonly columns: readonly string[];
  readonly rows: Rows;
  readonly rowCount: number;
  readonly truncated: boolean;
  readonly ms: number;
  readonly plan: readonly string[];
  /** Rows or schema changed: measurements taken before no longer describe this database. */
  readonly changed: boolean;
  /** SQLite's own error text; it never contains user data beyond the query itself. */
  readonly error?: string;
}

export interface GeneratedCounts {
  readonly customers: number;
  readonly technicians: number;
  readonly orders: number;
}

// ---- UI -> worker ----
export type WorkerRequest =
  | { readonly type: 'generate'; readonly volume: number }
  | { readonly type: 'run'; readonly ids: readonly ScenarioId[] }
  | { readonly type: 'console'; readonly sql: string };

// ---- worker -> UI ----
export type WorkerResponse =
  | { readonly type: 'progress'; readonly pct: number }
  | {
      readonly type: 'generated';
      readonly volume: number;
      readonly ms: number;
      readonly counts: GeneratedCounts;
    }
  | { readonly type: 'scenarioStarted'; readonly id: ScenarioId }
  | { readonly type: 'scenarioResult'; readonly result: ScenarioResult }
  | { readonly type: 'runDone' }
  | { readonly type: 'consoleResult'; readonly result: ConsoleResult }
  | { readonly type: 'error'; readonly message: string };
