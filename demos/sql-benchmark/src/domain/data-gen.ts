// Pure synthetic data generator. No DB, no DOM. Deterministic via seed.

import { DEFAULT_SEED, mulberry32, pick, randInt } from './prng';

export const ANCHOR = '2026-12-01 00:00:00'; // fixed data anchor; never `new Date()`
export const MONTHS_HISTORY = 24;
export const CUSTOMER_RATIO = 0.05; // ~5% of order volume
export const TECHNICIAN_COUNT = 200;

export const VOLUMES = [25000, 100000, 250000] as const;
export const DEFAULT_VOLUME = 100000;

const FIRST_NAMES = [
  'Ana',
  'Bruno',
  'Carla',
  'Diego',
  'Eva',
  'Felipe',
  'Gina',
  'Hugo',
  'Iris',
  'João',
  'Karla',
  'Luca',
];
const LAST_NAMES = [
  'Silva',
  'Souza',
  'Oliveira',
  'Santos',
  'Pereira',
  'Lima',
  'Costa',
  'Alves',
  'Ribeiro',
  'Martins',
];
const CITIES = [
  'São Paulo',
  'Rio de Janeiro',
  'Belo Horizonte',
  'Curitiba',
  'Porto Alegre',
  'Recife',
  'Salvador',
  'Fortaleza',
];
const SEGMENTS = ['varejo', 'indústria', 'serviços', 'saúde', 'educação'];
const TEAMS = ['campo', 'suporte', 'infra', 'retenção'];
const STATUSES = [
  'done',
  'done',
  'done',
  'done',
  'done',
  'open',
  'in_progress',
  'cancelled',
] as const; // mostly done

export type OrderStatus = (typeof STATUSES)[number];

export interface CustomerRow {
  readonly id: number;
  readonly name: string;
  readonly city: string;
  readonly segment: string;
}

export interface TechnicianRow {
  readonly id: number;
  readonly name: string;
  readonly team: string;
}

export interface ServiceOrderRow {
  readonly id: number;
  readonly customer_id: number;
  readonly technician_id: number;
  readonly status: OrderStatus;
  readonly priority: number;
  readonly city: string;
  readonly created_at: string;
  readonly closed_at: string | null;
  readonly total_cents: number;
}

export interface GeneratedData {
  readonly customers: CustomerRow[];
  readonly technicians: TechnicianRow[];
  readonly orders: ServiceOrderRow[];
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

// UTC on both sides, so the same seed yields the same data in every time zone.
function anchorMs(): number {
  const [datePart, timePart] = ANCHOR.split(' ');
  const [y, m, d] = (datePart ?? '2026-12-01').split('-').map(Number);
  const [hh, mm, ss] = (timePart ?? '00:00:00').split(':').map(Number);
  return Date.UTC(y ?? 2026, (m ?? 12) - 1, d ?? 1, hh ?? 0, mm ?? 0, ss ?? 0);
}

function formatTs(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())} ${pad2(
    date.getUTCHours(),
  )}:${pad2(date.getUTCMinutes())}:${pad2(date.getUTCSeconds())}`;
}

const ANCHOR_MS = anchorMs();
const START_MS = ANCHOR_MS - MONTHS_HISTORY * 30 * 24 * 60 * 60 * 1000; // ~24 months back (deterministic)
const RANGE_MS = ANCHOR_MS - START_MS;

export function generateData(seed = DEFAULT_SEED, volume = DEFAULT_VOLUME): GeneratedData {
  const rng = mulberry32(seed);
  const customerCount = Math.max(1, Math.round(volume * CUSTOMER_RATIO));

  const customers: CustomerRow[] = [];
  for (let i = 1; i <= customerCount; i += 1) {
    customers.push({
      id: i,
      name: `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`,
      city: pick(rng, CITIES),
      segment: pick(rng, SEGMENTS),
    });
  }

  const technicians: TechnicianRow[] = [];
  for (let i = 1; i <= TECHNICIAN_COUNT; i += 1) {
    technicians.push({
      id: i,
      name: `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`,
      team: pick(rng, TEAMS),
    });
  }

  const orders: ServiceOrderRow[] = [];
  for (let i = 1; i <= volume; i += 1) {
    const status = pick(rng, STATUSES);
    const createdMs = START_MS + Math.floor(rng() * RANGE_MS);
    const closed =
      status === 'done' || status === 'cancelled'
        ? formatTs(createdMs + randInt(rng, 1, 72) * 3600000)
        : null;
    orders.push({
      id: i,
      customer_id: randInt(rng, 1, customerCount),
      technician_id: randInt(rng, 1, TECHNICIAN_COUNT),
      status,
      priority: randInt(rng, 1, 4),
      city: pick(rng, CITIES),
      created_at: formatTs(createdMs),
      closed_at: closed,
      total_cents: randInt(rng, 500, 500000),
    });
  }

  return { customers, technicians, orders };
}
