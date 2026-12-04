// Scenario definitions (pure). The SQL shown in the UI is exactly the SQL the engine runs.

export type ScenarioId =
  'customer' | 'composite' | 'nonSargable' | 'pagination' | 'nPlusOne' | 'covering' | 'writeCost';

export interface VariantDef {
  /** Statement measured (scenario 5 "before" also runs `followUpSql` once per row). */
  readonly sql: string;
  /** Indexes that exist while this variant runs (created and dropped outside the timer). */
  readonly indexes: readonly string[];
  readonly followUpSql?: string;
}

export interface ScenarioDef {
  readonly id: ScenarioId;
  readonly order: number;
  readonly before: VariantDef;
  readonly after: VariantDef;
  /** Scenario 7 measures a cost: "after" is expected to be slower. */
  readonly measuresCost?: boolean;
}

export const PAGE_SIZE = 50;
export const NPLUSONE_ROWS = 200;
export const INSERT_ROWS = 2000;
export const PAGINATION_OFFSET_FRACTION = 0.4;

const IDX_CUSTOMER = 'CREATE INDEX idx_orders_customer ON service_orders(customer_id)';
const IDX_STATUS_CITY_CREATED =
  'CREATE INDEX idx_orders_status_city_created ON service_orders(status, city, created_at)';
const IDX_CREATED = 'CREATE INDEX idx_orders_created ON service_orders(created_at)';
const IDX_CREATED_ID = 'CREATE INDEX idx_orders_created_id ON service_orders(created_at, id)';
const IDX_COVER =
  'CREATE INDEX idx_orders_cover ON service_orders(created_at, technician_id, total_cents)';

const CUSTOMER_SQL = `SELECT id, status, total_cents, created_at
FROM service_orders
WHERE customer_id = ?`;

const COMPOSITE_SQL = `SELECT id, customer_id, created_at, total_cents
FROM service_orders
WHERE status = 'open' AND city = ?
ORDER BY created_at DESC, id DESC
LIMIT ${PAGE_SIZE}`;

const MONTH_TOTALS = `SELECT COUNT(*) AS orders, SUM(total_cents) AS total
FROM service_orders`;

const TECHNICIAN_MONTH_SQL = `SELECT technician_id, COUNT(*) AS orders, SUM(total_cents) AS total
FROM service_orders
WHERE created_at >= ? AND created_at < ?
GROUP BY technician_id`;

const INSERT_SQL = `INSERT INTO service_orders
  (customer_id, technician_id, status, priority, city, created_at, closed_at, total_cents)
VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

export const SCENARIOS: readonly ScenarioDef[] = [
  {
    id: 'customer',
    order: 1,
    before: { sql: CUSTOMER_SQL, indexes: [] },
    after: { sql: CUSTOMER_SQL, indexes: [IDX_CUSTOMER] },
  },
  {
    id: 'composite',
    order: 2,
    before: { sql: COMPOSITE_SQL, indexes: [] },
    after: { sql: COMPOSITE_SQL, indexes: [IDX_STATUS_CITY_CREATED] },
  },
  {
    // The index exists in both: the function on the column is what stops it being used.
    id: 'nonSargable',
    order: 3,
    before: {
      sql: `${MONTH_TOTALS}\nWHERE strftime('%Y-%m', created_at) = ?`,
      indexes: [IDX_CREATED],
    },
    after: {
      sql: `${MONTH_TOTALS}\nWHERE created_at >= ? AND created_at < ?`,
      indexes: [IDX_CREATED],
    },
  },
  {
    // Same index in both: OFFSET still walks and discards every skipped row.
    id: 'pagination',
    order: 4,
    before: {
      sql: `SELECT id, customer_id, created_at, total_cents
FROM service_orders
ORDER BY created_at, id
LIMIT ${PAGE_SIZE} OFFSET ?`,
      indexes: [IDX_CREATED_ID],
    },
    after: {
      sql: `SELECT id, customer_id, created_at, total_cents
FROM service_orders
WHERE (created_at, id) > (?, ?)
ORDER BY created_at, id
LIMIT ${PAGE_SIZE}`,
      indexes: [IDX_CREATED_ID],
    },
  },
  {
    id: 'nPlusOne',
    order: 5,
    before: {
      sql: `SELECT id, customer_id, created_at, total_cents
FROM service_orders
ORDER BY created_at DESC, id DESC
LIMIT ${NPLUSONE_ROWS}`,
      followUpSql: 'SELECT name FROM customers WHERE id = ?',
      indexes: [IDX_CREATED],
    },
    after: {
      sql: `SELECT o.id, o.customer_id, o.created_at, o.total_cents, c.name
FROM service_orders o
JOIN customers c ON c.id = o.customer_id
ORDER BY o.created_at DESC, o.id DESC
LIMIT ${NPLUSONE_ROWS}`,
      indexes: [IDX_CREATED],
    },
  },
  {
    id: 'covering',
    order: 6,
    before: { sql: TECHNICIAN_MONTH_SQL, indexes: [IDX_CREATED] },
    after: { sql: TECHNICIAN_MONTH_SQL, indexes: [IDX_COVER] },
  },
  {
    id: 'writeCost',
    order: 7,
    measuresCost: true,
    before: { sql: INSERT_SQL, indexes: [] },
    after: { sql: INSERT_SQL, indexes: [IDX_CUSTOMER, IDX_CREATED_ID, IDX_COVER] },
  },
];

export function scenarioById(id: ScenarioId): ScenarioDef {
  const def = SCENARIOS.find((s) => s.id === id);
  if (!def) throw new Error(`unknown scenario: ${id}`);
  return def;
}

/** OFFSET used by the deep-pagination scenario: 40% of the rows. */
export function paginationOffset(volume: number): number {
  return Math.floor(volume * PAGINATION_OFFSET_FRACTION);
}

/** `CREATE INDEX name ON ...` -> `name`. */
export function indexName(ddl: string): string {
  const match = /CREATE INDEX (\w+)/i.exec(ddl);
  if (!match?.[1]) throw new Error(`not a CREATE INDEX statement: ${ddl}`);
  return match[1];
}

/** Every secondary index any scenario may create (to reset the database to neutral). */
export function allIndexNames(): string[] {
  const names = SCENARIOS.flatMap((s) => [...s.before.indexes, ...s.after.indexes]).map(indexName);
  return [...new Set(names)];
}
