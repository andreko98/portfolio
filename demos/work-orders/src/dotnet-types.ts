import type { EvaluationResult, ResultDto, TenantConfig, WorkOrder } from './types';

export interface CreateOrderPayload {
  readonly tenantId: string;
  readonly title: string;
  readonly location: string;
  readonly priority: string;
  readonly estimatedCostCents: number;
  readonly actor: string;
}

export interface TransitionPayload {
  readonly action: string;
  readonly actor: string;
  readonly approver?: string;
  readonly technicianName?: string;
  readonly note?: string;
  readonly reason?: string;
}

export interface DotnetApi {
  GetTenants(): string;
  CreateSeed(nowIso: string, lang: string): string;
  CreateOrder(requestJson: string, existingOrdersJson: string, nowIso: string): string;
  TransitionOrder(orderJson: string, requestJson: string, nowIso: string): string;
  EvaluateOrders(ordersJson: string, nowIso: string): string;
}

export function parseTenants(json: string): TenantConfig[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? (value as TenantConfig[]) : [];
  } catch {
    return [];
  }
}

export function parseSeed(json: string): WorkOrder[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? (value as WorkOrder[]) : [];
  } catch {
    return [];
  }
}

export function parseResult(json: string): ResultDto<WorkOrder> {
  try {
    const value: unknown = JSON.parse(json);
    if (value && typeof value === 'object' && 'ok' in value) return value as ResultDto<WorkOrder>;
    return { ok: false, error: { code: 'INVALID_JSON', messageKey: 'error.INVALID_JSON' } };
  } catch {
    return { ok: false, error: { code: 'INVALID_JSON', messageKey: 'error.INVALID_JSON' } };
  }
}

export function parseEvaluation(json: string): EvaluationResult {
  try {
    return JSON.parse(json) as EvaluationResult;
  } catch {
    return {
      orders: [],
      summary: {
        total: 0,
        pendingApproval: 0,
        inField: 0,
        completed: 0,
        cancelled: 0,
        slaBreached: 0,
        slaAtRisk: 0,
      },
    };
  }
}
