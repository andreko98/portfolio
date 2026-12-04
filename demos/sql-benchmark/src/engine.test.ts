import { createRequire } from 'node:module';
import initSqlJs, { type Database } from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';

import { generateData } from './domain/data-gen';
import { DEFAULT_SEED } from './domain/prng';
import type { ScenarioResult } from './domain/protocol';
import { SCENARIOS, type ScenarioId } from './domain/scenarios';
import {
  CONSOLE_MAX_ROWS,
  DEFAULT_MEASURE,
  buildDatabase,
  measure,
  queryRows,
  runConsole,
  runScenario,
  type MeasureOptions,
} from './engine';

const require = createRequire(import.meta.url);
const VOLUME = 5000; // small, so the suite stays fast
const QUICK: MeasureOptions = {
  ...DEFAULT_MEASURE,
  warmup: 0,
  samples: 3,
  minSamples: 2,
  maxBatch: 3,
};

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: Database;
const results = new Map<ScenarioId, ScenarioResult>();

beforeAll(async () => {
  SQL = await initSqlJs({ locateFile: (file) => require.resolve(`sql.js/dist/${file}`) });
  db = buildDatabase(SQL, generateData(DEFAULT_SEED, VOLUME));
  for (const scenario of SCENARIOS)
    results.set(scenario.id, runScenario(db, scenario.id, VOLUME, QUICK));
});

const plan = (id: ScenarioId, side: 'before' | 'after'): string =>
  (results.get(id)?.[side].plan ?? []).join(' | ').toUpperCase();

describe('every scenario', () => {
  it.each(SCENARIOS.map((s) => s.id))('%s returns the same result before and after', (id) => {
    expect(results.get(id)?.identical).toBe(true);
  });

  it('leaves no secondary index behind', () => {
    expect(queryRows(db, "SELECT name FROM sqlite_master WHERE type = 'index'")).toEqual([]);
  });

  it('returns rows in every read scenario (no empty comparison)', () => {
    for (const s of SCENARIOS.filter((d) => !d.measuresCost)) {
      expect(results.get(s.id)?.before.rows, s.id).toBeGreaterThan(0);
    }
  });
});

describe('execution plans prove what each scenario claims', () => {
  it('customer: table scan without index, index search with it', () => {
    expect(plan('customer', 'before')).toContain('SCAN SERVICE_ORDERS');
    expect(plan('customer', 'after')).toContain('USING INDEX IDX_ORDERS_CUSTOMER');
  });

  it('composite: the index also removes the sort', () => {
    expect(plan('composite', 'before')).toContain('TEMP B-TREE FOR ORDER BY');
    expect(plan('composite', 'after')).toContain('USING INDEX IDX_ORDERS_STATUS_CITY_CREATED');
    expect(plan('composite', 'after')).not.toContain('TEMP B-TREE');
  });

  it('non-sargable: the same index is ignored when the column is wrapped in a function', () => {
    expect(plan('nonSargable', 'before')).not.toContain('SEARCH');
    expect(plan('nonSargable', 'after')).toContain(
      'SEARCH SERVICE_ORDERS USING INDEX IDX_ORDERS_CREATED',
    );
  });

  it('pagination: both use the index; only keyset can seek', () => {
    expect(plan('pagination', 'before')).toContain(
      'SCAN SERVICE_ORDERS USING INDEX IDX_ORDERS_CREATED_ID',
    );
    expect(plan('pagination', 'after')).toContain(
      'SEARCH SERVICE_ORDERS USING INDEX IDX_ORDERS_CREATED_ID',
    );
  });

  it('N+1: one extra query per row before, a single join after', () => {
    expect(plan('nPlusOne', 'before')).toContain('+ 200 ×');
    expect(plan('nPlusOne', 'after')).toContain('SEARCH C USING INTEGER PRIMARY KEY');
    expect(results.get('nPlusOne')?.before.rows).toBe(200);
  });

  it('covering: only the covering index answers without the table', () => {
    expect(plan('covering', 'before')).not.toContain('COVERING INDEX');
    expect(plan('covering', 'after')).toContain('COVERING INDEX IDX_ORDERS_COVER');
  });

  it('write cost: indexes take space and the result is reported as a cost', () => {
    const result = results.get('writeCost');
    expect(result?.kind).toBe('cost');
    expect(result?.writeCost?.sizeWithIndexesBytes).toBeGreaterThan(
      result?.writeCost?.sizeWithoutIndexesBytes ?? Infinity,
    );
  });
});

it('an index makes the customer lookup faster', () => {
  expect(results.get('customer')?.factor).toBeGreaterThan(1);
});

describe('measure (fake clock)', () => {
  const clock = (costMs: number): Pick<MeasureOptions, 'now'> & { runOnce: () => void } => {
    let t = 0;
    return { now: () => t, runOnce: () => void (t += costMs) };
  };

  it('batches fast statements so one sample is above the timer resolution', () => {
    const c = clock(0.1);
    const timing = measure(c.runOnce, { ...DEFAULT_MEASURE, now: c.now });
    expect(timing.batch).toBe(20);
    expect(timing.p50).toBeCloseTo(0.1);
  });

  it('runs slow statements once per sample, with fewer samples', () => {
    const c = clock(400);
    const timing = measure(c.runOnce, { ...DEFAULT_MEASURE, now: c.now });
    expect(timing.batch).toBe(1);
    expect(timing.samples).toBe(DEFAULT_MEASURE.minSamples);
  });
});

describe('SQL console', () => {
  it('keeps at most 200 rows in memory and reports the real count', () => {
    const result = runConsole(db, 'SELECT id FROM service_orders;');
    expect(result.rows).toHaveLength(CONSOLE_MAX_ROWS);
    expect(result.rowCount).toBe(VOLUME);
    expect(result.truncated).toBe(true);
  });

  it('an index created in the console does not leak into the next scenario run', () => {
    runConsole(db, 'CREATE INDEX my_index ON service_orders(customer_id)');
    const result = runScenario(db, 'customer', VOLUME, QUICK);
    expect(result.before.plan.join(' ')).toContain('SCAN service_orders');
    expect(queryRows(db, "SELECT name FROM sqlite_master WHERE type = 'index'")).toEqual([]);
  });

  it('reports whether a statement changed the data or the schema', () => {
    expect(runConsole(db, 'SELECT COUNT(*) FROM customers').changed).toBe(false);
    expect(runConsole(db, 'UPDATE customers SET name = name WHERE id = 1').changed).toBe(true);
    expect(runConsole(db, 'CREATE TABLE scratch (x)').changed).toBe(true);
    expect(runConsole(db, 'DROP TABLE scratch').changed).toBe(true);
  });

  it('the write-cost scenario cleans up even after the console empties the table', () => {
    const small = buildDatabase(SQL, generateData(DEFAULT_SEED, 200));
    runConsole(small, 'DELETE FROM service_orders');
    const result = runScenario(small, 'writeCost', 200, QUICK);
    expect(result.identical).toBe(true);
    expect(queryRows(small, 'SELECT COUNT(*) FROM service_orders')).toEqual([[0]]);
    small.close();
  });

  it('returns the SQLite error instead of throwing', () => {
    expect(runConsole(db, 'SELEC 1').error).toMatch(/syntax error/);
  });
});
