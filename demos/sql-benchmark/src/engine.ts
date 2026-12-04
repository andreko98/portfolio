// Benchmark engine over a sql.js database. No DOM and no worker globals: the worker and the
// tests run exactly this code.

import type { Database, SqlJsStatic, Statement, SqlValue } from 'sql.js';

import { resultsIdentical } from './domain/correctness';
import type { GeneratedData } from './domain/data-gen';
import type {
  CellValue,
  ConsoleResult,
  Rows,
  ScenarioResult,
  VariantResult,
} from './domain/protocol';
import {
  INSERT_ROWS,
  paginationOffset,
  scenarioById,
  type ScenarioId,
  type VariantDef,
} from './domain/scenarios';
import { p50, p95, min, safeFactor } from './domain/stats';

export const CONSOLE_MAX_ROWS = 200;

/** Month used by the month-window scenarios (the last full month before the data anchor). */
export const REPORT_MONTH = {
  label: '2026-11',
  start: '2026-11-01 00:00:00',
  end: '2026-12-01 00:00:00',
};

export interface MeasureOptions {
  readonly warmup: number;
  readonly samples: number;
  /** Fast statements run in batches until one sample takes about this long (timer resolution). */
  readonly targetSampleMs: number;
  readonly maxBatch: number;
  /** Above this, a single execution is slow enough: take fewer samples. */
  readonly slowRunMs: number;
  readonly minSamples: number;
  readonly now: () => number;
}

export const DEFAULT_MEASURE: MeasureOptions = {
  warmup: 2,
  samples: 15,
  targetSampleMs: 2,
  maxBatch: 50,
  slowRunMs: 150,
  minSamples: 5,
  now: () => performance.now(),
};

type Params = (run: number) => SqlValue[];

// ---------------- database ----------------

export function buildDatabase(
  SQL: SqlJsStatic,
  data: GeneratedData,
  onProgress: (pct: number) => void = () => undefined,
): Database {
  const db = new SQL.Database();
  db.run(`CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT, segment TEXT);
    CREATE TABLE technicians (id INTEGER PRIMARY KEY, name TEXT, team TEXT);
    CREATE TABLE service_orders (
      id INTEGER PRIMARY KEY, customer_id INTEGER, technician_id INTEGER, status TEXT,
      priority INTEGER, city TEXT, created_at TEXT, closed_at TEXT, total_cents INTEGER)`);
  db.run('BEGIN');
  insertAll(db, 'INSERT INTO customers VALUES (?, ?, ?, ?)', data.customers, (c) => [
    c.id,
    c.name,
    c.city,
    c.segment,
  ]);
  insertAll(db, 'INSERT INTO technicians VALUES (?, ?, ?)', data.technicians, (t) => [
    t.id,
    t.name,
    t.team,
  ]);
  const step = Math.max(1, Math.floor(data.orders.length / 50));
  insertAll(
    db,
    'INSERT INTO service_orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    data.orders,
    (o) => [
      o.id,
      o.customer_id,
      o.technician_id,
      o.status,
      o.priority,
      o.city,
      o.created_at,
      o.closed_at,
      o.total_cents,
    ],
    (index) => {
      if (index % step === 0) onProgress(Math.round((index / data.orders.length) * 100));
    },
  );
  db.run('COMMIT');
  onProgress(100);
  return db;
}

function insertAll<T>(
  db: Database,
  sql: string,
  items: readonly T[],
  toRow: (item: T) => SqlValue[],
  onRow?: (index: number) => void,
): void {
  const stmt = db.prepare(sql);
  try {
    items.forEach((item, index) => {
      stmt.run(toRow(item));
      onRow?.(index);
    });
  } finally {
    stmt.free();
  }
}

export function queryRows(db: Database, sql: string, params: SqlValue[] = []): Rows {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows: Rows = [];
    while (stmt.step()) rows.push(toCells(stmt.get()));
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryPlan(db: Database, sql: string, params: SqlValue[] = []): string[] {
  // EXPLAIN QUERY PLAN rows are (id, parent, notused, detail).
  return queryRows(db, `EXPLAIN QUERY PLAN ${sql}`, params).map((row) => String(row[3] ?? ''));
}

/** Bytes actually in use (free pages left by deletes are not counted). */
export function usedBytes(db: Database): number {
  const [[pages, free, size]] = queryRows(
    db,
    'SELECT p.page_count, f.freelist_count, s.page_size FROM pragma_page_count p, pragma_freelist_count f, pragma_page_size s',
  ) as [[number, number, number]];
  return (pages - free) * size;
}

function toCells(values: SqlValue[]): CellValue[] {
  return values.map((value) => (value instanceof Uint8Array ? '[blob]' : value));
}

/**
 * Leaves the database with no secondary index, so every variant starts from the same state.
 * Includes indexes created in the SQL console, which would otherwise skew the "before" runs.
 */
export function dropScenarioIndexes(db: Database): void {
  const names = queryRows(
    db,
    "SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL",
  ).map(([name]) => String(name));
  for (const name of names) db.run(`DROP INDEX IF EXISTS "${name.replaceAll('"', '""')}"`);
}

function applyIndexes(db: Database, indexes: readonly string[]): void {
  dropScenarioIndexes(db);
  for (const ddl of indexes) db.run(ddl);
  // Fresh statistics for the planner; outside the timer.
  db.run('ANALYZE');
}

// ---------------- measurement ----------------

interface Timing {
  readonly p50: number;
  readonly p95: number;
  readonly min: number;
  readonly samples: number;
  readonly batch: number;
}

/** Times `runOnce` (amortized per execution); batch size and sample count adapt to its speed. */
export function measure(runOnce: (run: number) => void, options: MeasureOptions): Timing {
  let run = 0;
  for (let i = 0; i < options.warmup; i += 1) runOnce(run++);

  const probeStart = options.now();
  runOnce(run++);
  const single = options.now() - probeStart;
  const batch =
    single >= options.targetSampleMs
      ? 1
      : Math.min(options.maxBatch, Math.ceil(options.targetSampleMs / Math.max(single, 0.001)));
  const sampleCount = single > options.slowRunMs ? options.minSamples : options.samples;

  const samples: number[] = [];
  for (let s = 0; s < sampleCount; s += 1) {
    const start = options.now();
    for (let b = 0; b < batch; b += 1) runOnce(run++);
    samples.push((options.now() - start) / batch);
  }
  return { p50: p50(samples), p95: p95(samples), min: min(samples), samples: sampleCount, batch };
}

function drain(stmt: Statement, params: SqlValue[]): void {
  stmt.bind(params);
  while (stmt.step()) {
    // Step through every row: the cost of producing them is what is measured.
  }
  stmt.reset();
}

function collect(stmt: Statement, params: SqlValue[]): Rows {
  stmt.bind(params);
  const rows: Rows = [];
  while (stmt.step()) rows.push(toCells(stmt.get()));
  stmt.reset();
  return rows;
}

// ---------------- scenarios ----------------

interface ScenarioParams {
  readonly before: Params;
  readonly after: Params;
}

/** Parameters for each scenario, derived from the data so they stay valid for every volume. */
export function scenarioParams(db: Database, id: ScenarioId, volume: number): ScenarioParams {
  switch (id) {
    case 'customer': {
      const [[count]] = queryRows(db, 'SELECT COUNT(*) FROM customers') as [[number]];
      // A different customer on every run (stride over a prime), so the cache is not always hot.
      const pick: Params = (run) => [1 + ((run * 7919) % count)];
      return { before: pick, after: pick };
    }
    case 'composite': {
      const [[city]] = queryRows(
        db,
        "SELECT city FROM service_orders WHERE status = 'open' GROUP BY city ORDER BY COUNT(*) DESC, city LIMIT 1",
      ) as [[string]];
      return { before: () => [city], after: () => [city] };
    }
    case 'nonSargable':
      return {
        before: () => [REPORT_MONTH.label],
        after: () => [REPORT_MONTH.start, REPORT_MONTH.end],
      };
    case 'pagination': {
      const offset = paginationOffset(volume);
      // The keyset cursor is the last row of the previous page, so both return the same page.
      const [[createdAt, lastId]] = queryRows(
        db,
        'SELECT created_at, id FROM service_orders ORDER BY created_at, id LIMIT 1 OFFSET ?',
        [offset - 1],
      ) as [[string, number]];
      return { before: () => [offset], after: () => [createdAt, lastId] };
    }
    case 'nPlusOne':
      return { before: () => [], after: () => [] };
    case 'covering':
      return {
        before: () => [REPORT_MONTH.start, REPORT_MONTH.end],
        after: () => [REPORT_MONTH.start, REPORT_MONTH.end],
      };
    case 'writeCost':
      return { before: () => [], after: () => [] };
  }
}

interface VariantRun {
  readonly result: VariantResult;
  readonly firstRows: Rows;
}

function runReadVariant(
  db: Database,
  variant: VariantDef,
  params: Params,
  options: MeasureOptions,
): VariantRun {
  applyIndexes(db, variant.indexes);
  const plan = queryPlan(db, variant.sql, params(0));
  const stmt = db.prepare(variant.sql);
  const followUp = variant.followUpSql ? db.prepare(variant.followUpSql) : null;
  try {
    // N+1: one query for the list, then one query per row (customer_id is column 1).
    const execute = (run: number): Rows => {
      const rows = collect(stmt, params(run));
      if (!followUp) return rows;
      return rows.map((row) => [...row, collect(followUp, [row[1] ?? null])[0]?.[0] ?? null]);
    };
    const firstRows = execute(0);
    const timing = measure(
      followUp ? (run) => void execute(run) : (run) => drain(stmt, params(run)),
      options,
    );
    const followUpPlan = followUp
      ? [`+ ${firstRows.length} × ${queryPlan(db, variant.followUpSql ?? '', [1]).join(' ')}`]
      : [];
    return {
      result: { ...timing, rows: firstRows.length, plan: [...plan, ...followUpPlan] },
      firstRows,
    };
  } finally {
    stmt.free();
    followUp?.free();
  }
}

export function runScenario(
  db: Database,
  id: ScenarioId,
  volume: number,
  options: MeasureOptions = DEFAULT_MEASURE,
): ScenarioResult {
  const def = scenarioById(id);
  try {
    if (def.measuresCost) return runWriteCost(db, def.before, def.after, options);
    const params = scenarioParams(db, id, volume);
    const before = runReadVariant(db, def.before, params.before, options);
    const after = runReadVariant(db, def.after, params.after, options);
    return {
      id,
      before: before.result,
      after: after.result,
      kind: 'speedup',
      factor: safeFactor(before.result.p50, after.result.p50),
      identical: resultsIdentical(before.firstRows, after.firstRows),
    };
  } finally {
    dropScenarioIndexes(db);
  }
}

// ---------------- scenario 7: the cost of indexes ----------------

function syntheticOrder(n: number): SqlValue[] {
  return [
    1 + (n % 97),
    1 + (n % 13),
    'open',
    1 + (n % 4),
    'Curitiba',
    REPORT_MONTH.start,
    null,
    1000 + n,
  ];
}

function runWriteCost(
  db: Database,
  before: VariantDef,
  after: VariantDef,
  options: MeasureOptions,
): ScenarioResult {
  // COALESCE: the console may have emptied the table, and `id > NULL` matches nothing.
  const [[maxId]] = queryRows(db, 'SELECT COALESCE(MAX(id), 0) FROM service_orders') as [[number]];
  const insertedCheck = (): Rows =>
    queryRows(db, 'SELECT COUNT(*), SUM(total_cents) FROM service_orders WHERE id > ?', [maxId]);
  const removeInserted = (): void => {
    db.run('DELETE FROM service_orders WHERE id > ?', [maxId]);
  };

  const timeInserts = (variant: VariantDef): { timing: Timing; check: Rows } => {
    applyIndexes(db, variant.indexes);
    const stmt = db.prepare(variant.sql);
    const samples: number[] = [];
    let check: Rows = [];
    try {
      for (let s = 0; s < options.minSamples; s += 1) {
        const start = options.now();
        db.run('BEGIN');
        for (let n = 0; n < INSERT_ROWS; n += 1) stmt.run(syntheticOrder(n));
        db.run('COMMIT');
        samples.push(options.now() - start);
        if (s === 0) check = insertedCheck();
        removeInserted(); // outside the timer
      }
    } finally {
      stmt.free();
    }
    return {
      timing: {
        p50: p50(samples),
        p95: p95(samples),
        min: min(samples),
        samples: samples.length,
        batch: 1,
      },
      check,
    };
  };

  dropScenarioIndexes(db);
  const sizeWithoutIndexesBytes = usedBytes(db);
  const createStart = options.now();
  for (const ddl of after.indexes) db.run(ddl);
  const createIndexMs = options.now() - createStart;
  const sizeWithIndexesBytes = usedBytes(db);

  const without = timeInserts(before);
  const withIndexes = timeInserts(after);
  return {
    id: 'writeCost',
    before: { ...without.timing, rows: INSERT_ROWS, plan: [] },
    after: { ...withIndexes.timing, rows: INSERT_ROWS, plan: [] },
    kind: 'cost',
    factor: safeFactor(withIndexes.timing.p50, without.timing.p50),
    identical: resultsIdentical(without.check, withIndexes.check),
    writeCost: { createIndexMs, sizeWithoutIndexesBytes, sizeWithIndexesBytes },
  };
}

// ---------------- SQL console ----------------

/** Runs the first statement, keeping at most CONSOLE_MAX_ROWS rows in memory. */
/** Changes whenever rows or the schema change, so the UI knows old measurements are stale. */
function databaseVersion(db: Database): string {
  const [[changes]] = queryRows(db, 'SELECT total_changes()');
  const [[schema]] = queryRows(db, 'PRAGMA schema_version');
  return `${String(changes)}:${String(schema)}`;
}

export function runConsole(
  db: Database,
  sql: string,
  now = () => performance.now(),
): ConsoleResult {
  const statement = sql.trim().replace(/;\s*$/, '');
  const empty = {
    columns: [],
    rows: [],
    rowCount: 0,
    truncated: false,
    ms: 0,
    plan: [],
    changed: false,
  };
  if (statement.length === 0) return empty;

  let plan: string[] = [];
  if (/^(select|with)\b/i.test(statement)) {
    try {
      plan = queryPlan(db, statement);
    } catch {
      // The query itself will report the error below.
    }
  }

  const before = databaseVersion(db);
  const start = now();
  let stmt: Statement | null = null;
  try {
    stmt = db.prepare(statement);
    const rows: Rows = [];
    let rowCount = 0;
    while (stmt.step()) {
      rowCount += 1;
      if (rows.length < CONSOLE_MAX_ROWS) rows.push(toCells(stmt.get()));
    }
    return {
      columns: stmt.getColumnNames(),
      rows,
      rowCount,
      truncated: rowCount > CONSOLE_MAX_ROWS,
      ms: now() - start,
      plan,
      changed: databaseVersion(db) !== before,
    };
  } catch (error) {
    return {
      ...empty,
      ms: now() - start,
      changed: databaseVersion(db) !== before,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    stmt?.free();
  }
}
