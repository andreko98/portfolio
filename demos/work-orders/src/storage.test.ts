import { afterEach, describe, expect, it } from 'vitest';

import { coerceOrder, emptyState, loadState, parseState, saveState, STORAGE_KEY } from './storage';
import type { WorkOrder } from './types';

function validOrder(): Record<string, unknown> {
  return {
    id: 'o1',
    code: 'OS-1001',
    tenantId: 'voltaris',
    title: 'Trocar medidor',
    location: 'Rua A',
    priority: 'P2',
    estimatedCostCents: 1000,
    status: 'Approved',
    createdAt: '2026-12-01T12:00:00.000Z',
    dueAt: '2026-12-02T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    auditLog: [
      {
        sequence: 1,
        timestamp: '2026-12-01T12:00:00.000Z',
        action: 'created',
        toStatus: 'Approved',
        actor: 'x',
      },
    ],
  };
}

const SEED: WorkOrder[] = [];

describe('parseState', () => {
  it('wrong version -> null', () =>
    expect(
      parseState(JSON.stringify({ version: 2, activeTenantId: 'voltaris', ordersByTenant: {} })),
    ).toBeNull());
  it('corrupt JSON -> null', () => {
    expect(parseState('{not json')).toBeNull();
    expect(parseState('null')).toBeNull();
  });
  it('discards only invalid; empty list stays empty', () => {
    const raw = JSON.stringify({
      version: 1,
      activeTenantId: 'logvia',
      ordersByTenant: { voltaris: [validOrder(), { id: 'x' }, null, 42], logvia: [] },
    });
    const state = parseState(raw);
    expect(state?.activeTenantId).toBe('logvia');
    expect(state?.ordersByTenant.voltaris.length).toBe(1);
    expect(state?.ordersByTenant.logvia.length).toBe(0);
  });
  it('validate fields', () => {
    expect(coerceOrder({ ...validOrder(), title: 'ab' })).toBeNull();
    expect(coerceOrder({ ...validOrder(), location: 'a' })).toBeNull();
    expect(coerceOrder({ ...validOrder(), priority: 'P9' })).toBeNull();
    expect(coerceOrder({ ...validOrder(), estimatedCostCents: 0 })).toBeNull();
    expect(coerceOrder({ ...validOrder(), status: 'Nope' })).toBeNull();
    expect(coerceOrder({ ...validOrder(), dueAt: 'nope' })).toBeNull();
    expect(coerceOrder(validOrder())).not.toBeNull();
  });
});

function installWindow(store: Record<string, string>, throwOnAccess: boolean): void {
  const localStorage = {
    getItem: (k: string): string | null => {
      if (throwOnAccess) throw new Error('blocked');
      return k in store ? store[k] : null;
    },
    setItem: (k: string, v: string): void => {
      if (throwOnAccess) throw new Error('QuotaExceeded');
      store[k] = v;
    },
  };
  (globalThis as { window?: unknown }).window = { localStorage };
}

describe('storage', () => {
  afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  it('setItem + getItem in try/catch; blocked -> in-memory + flag', () => {
    const store: Record<string, string> = {};
    installWindow(store, false);
    expect(saveState(emptyState())).toBe(true);
    expect(store[STORAGE_KEY]).toBeTruthy();
    installWindow({}, true);
    expect(saveState(emptyState())).toBe(false);
    expect(loadState(SEED).storageBlocked).toBe(true);
  });

  it('key absent -> seed; existing empty list -> kept', () => {
    installWindow({}, false);
    const seeded = loadState(SEED);
    expect(seeded.seeded).toBe(true);
    const empty: Record<string, string> = {
      [STORAGE_KEY]: JSON.stringify({
        version: 1,
        activeTenantId: 'voltaris',
        ordersByTenant: { voltaris: [], logvia: [] },
      }),
    };
    installWindow(empty, false);
    const loaded = loadState(SEED);
    expect(loaded.seeded).toBe(false);
    expect(loaded.state.ordersByTenant.voltaris.length).toBe(0);
  });
});
