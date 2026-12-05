// Persistence. Single key; try/catch always; validate on read; missing key vs empty list. In-memory fallback. No confirm().

import { isPriority, isTenantId, type AuditEntry, type Status, type WorkOrder } from './types';

export const STORAGE_KEY = 'work-orders:v1:state';

const STATUSES: readonly Status[] = [
  'PendingApproval',
  'Approved',
  'InField',
  'Completed',
  'Cancelled',
];

export interface PersistedState {
  readonly version: 1;
  readonly activeTenantId: string;
  readonly ordersByTenant: Record<string, WorkOrder[]>;
}

export interface LoadResult {
  readonly state: PersistedState;
  readonly storageBlocked: boolean;
  readonly seeded: boolean;
}

let memoryState: PersistedState | null = null;

export function emptyState(activeTenantId = 'voltaris'): PersistedState {
  return { version: 1, activeTenantId, ordersByTenant: { voltaris: [], logvia: [] } };
}

function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value);
}

function coerceAudit(item: unknown, seq: number): AuditEntry | null {
  if (typeof item !== 'object' || item === null) return null;
  const r = item as Record<string, unknown>;
  if (
    typeof r.timestamp !== 'string' ||
    typeof r.action !== 'string' ||
    typeof r.actor !== 'string' ||
    !isStatus(r.toStatus)
  )
    return null;
  return {
    sequence: typeof r.sequence === 'number' ? r.sequence : seq,
    timestamp: r.timestamp,
    action: r.action,
    fromStatus: isStatus(r.fromStatus) ? r.fromStatus : null,
    toStatus: r.toStatus,
    actor: r.actor,
    note: typeof r.note === 'string' ? r.note : null,
  };
}

export function coerceOrder(item: unknown): WorkOrder | null {
  if (typeof item !== 'object' || item === null) return null;
  const r = item as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.code !== 'string') return null;
  if (typeof r.tenantId !== 'string' || !isTenantId(r.tenantId)) return null;
  if (typeof r.title !== 'string' || r.title.trim().length < 3 || r.title.trim().length > 80)
    return null;
  if (
    typeof r.location !== 'string' ||
    r.location.trim().length < 2 ||
    r.location.trim().length > 60
  )
    return null;
  if (typeof r.priority !== 'string' || !isPriority(r.priority)) return null;
  if (
    typeof r.estimatedCostCents !== 'number' ||
    !Number.isInteger(r.estimatedCostCents) ||
    r.estimatedCostCents <= 0
  )
    return null;
  if (!isStatus(r.status)) return null;
  if (typeof r.createdAt !== 'string' || Number.isNaN(Date.parse(r.createdAt))) return null;
  if (typeof r.dueAt !== 'string' || Number.isNaN(Date.parse(r.dueAt))) return null;
  if (typeof r.updatedAt !== 'string' || Number.isNaN(Date.parse(r.updatedAt))) return null;
  const auditRaw = Array.isArray(r.auditLog) ? r.auditLog : [];
  const auditLog = auditRaw
    .map((a, i) => coerceAudit(a, i + 1))
    .filter((a): a is AuditEntry => a !== null);
  return {
    id: r.id,
    code: r.code,
    tenantId: r.tenantId,
    title: r.title.trim(),
    location: r.location.trim(),
    priority: r.priority,
    estimatedCostCents: r.estimatedCostCents,
    status: r.status,
    createdAt: r.createdAt,
    dueAt: r.dueAt,
    updatedAt: r.updatedAt,
    completedAt: typeof r.completedAt === 'string' ? r.completedAt : null,
    approvedBy: typeof r.approvedBy === 'string' ? r.approvedBy : null,
    technicianName: typeof r.technicianName === 'string' ? r.technicianName : null,
    auditLog,
  };
}

export function parseState(raw: string): PersistedState | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const r = data as Record<string, unknown>;
  if (r.version !== 1) return null;
  const activeTenantId =
    typeof r.activeTenantId === 'string' && isTenantId(r.activeTenantId)
      ? r.activeTenantId
      : 'voltaris';
  const ordersByTenant: Record<string, WorkOrder[]> = { voltaris: [], logvia: [] };
  if (typeof r.ordersByTenant === 'object' && r.ordersByTenant !== null) {
    for (const tenantId of ['voltaris', 'logvia']) {
      const list = (r.ordersByTenant as Record<string, unknown>)[tenantId];
      if (Array.isArray(list))
        ordersByTenant[tenantId] = list
          .map((o) => coerceOrder(o))
          .filter((o): o is WorkOrder => o !== null);
    }
  }
  return { version: 1, activeTenantId, ordersByTenant };
}

function seedState(seed: readonly WorkOrder[]): PersistedState {
  const byTenant: Record<string, WorkOrder[]> = { voltaris: [], logvia: [] };
  for (const o of seed) (byTenant[o.tenantId] ??= []).push(o);
  return { version: 1, activeTenantId: 'voltaris', ordersByTenant: byTenant };
}

export function loadState(seed: readonly WorkOrder[]): LoadResult {
  if (typeof window === 'undefined')
    return { state: memoryState ?? seedState(seed), storageBlocked: true, seeded: false };
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { state: memoryState ?? seedState(seed), storageBlocked: true, seeded: false };
  }
  if (raw === null) {
    const state = seedState(seed);
    saveState(state);
    return { state, storageBlocked: false, seeded: true };
  }
  const parsed = parseState(raw);
  if (parsed === null) return { state: seedState(seed), storageBlocked: false, seeded: true };
  memoryState = parsed;
  return { state: parsed, storageBlocked: false, seeded: false };
}

export function saveState(state: PersistedState): boolean {
  memoryState = state;
  try {
    if (typeof window === 'undefined') return false;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function restoreExample(seed: readonly WorkOrder[]): PersistedState {
  const state = seedState(seed);
  saveState(state);
  return state;
}
