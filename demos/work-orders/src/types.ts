// Shared TS types (UI layer). Domain logic lives in C# (WorkOrders.Domain). No re-implemented rules here.

export type Status = 'PendingApproval' | 'Approved' | 'InField' | 'Completed' | 'Cancelled';
export type Priority = 'P1' | 'P2' | 'P3' | 'P4';
export const PRIORITIES: readonly Priority[] = ['P1', 'P2', 'P3', 'P4'];

export type TenantId = 'voltaris' | 'logvia';

export interface AuditEntry {
  readonly sequence: number;
  readonly timestamp: string;
  readonly action: string;
  readonly fromStatus?: Status | null;
  readonly toStatus: Status;
  readonly actor: string;
  readonly note?: string | null;
}

export interface WorkOrder {
  readonly id: string;
  readonly code: string;
  readonly tenantId: string;
  readonly title: string;
  readonly location: string;
  readonly priority: Priority;
  readonly estimatedCostCents: number;
  readonly status: Status;
  readonly createdAt: string;
  readonly dueAt: string;
  readonly updatedAt: string;
  readonly completedAt?: string | null;
  readonly approvedBy?: string | null;
  readonly technicianName?: string | null;
  readonly auditLog: readonly AuditEntry[];
}

export interface TenantConfig {
  readonly id: string;
  readonly name: string;
  readonly brandAccent: string;
  readonly brandSoft: string;
  readonly brandBorder: string;
  readonly approvalThresholdCents: number;
  readonly slaHours: Readonly<Record<Priority, number>>;
}

export type SlaState = 'OnTrack' | 'AtRisk' | 'Breached' | 'Met' | 'NotApplicable';

export interface SlaEvaluation {
  readonly state: SlaState;
  readonly deltaMinutes: number;
  readonly dueAt: string;
}

export interface EvaluatedOrder {
  readonly order: WorkOrder;
  readonly sla: SlaEvaluation;
}

export interface OrderSummary {
  readonly total: number;
  readonly pendingApproval: number;
  readonly inField: number;
  readonly completed: number;
  readonly cancelled: number;
  readonly slaBreached: number;
  readonly slaAtRisk: number;
}

export interface EvaluationResult {
  readonly orders: readonly EvaluatedOrder[];
  readonly summary: OrderSummary;
}

export interface DomainError {
  readonly code: string;
  readonly messageKey: string;
  readonly params?: Record<string, string>;
}

export interface ResultDto<T> {
  readonly ok: boolean;
  readonly value?: T | null;
  readonly error?: DomainError | null;
}

export type TransitionAction = 'approve' | 'cancel' | 'dispatch' | 'complete';

export const DOMAIN_ERROR_CODES = [
  'TENANT_NOT_FOUND',
  'INVALID_TITLE',
  'INVALID_LOCATION',
  'INVALID_COST',
  'INVALID_PRIORITY',
  'INVALID_TRANSITION',
  'TERMINAL_STATUS',
  'APPROVER_REQUIRED',
  'TECHNICIAN_REQUIRED',
  'NOTE_REQUIRED',
  'REASON_REQUIRED',
  'TEXT_TOO_LONG',
  'INCONSISTENT_ORDER',
  'INVALID_JSON',
  'INTERNAL_ERROR',
] as const;

export type DomainErrorCode = (typeof DOMAIN_ERROR_CODES)[number];

export function isPriority(value: string): value is Priority {
  return (PRIORITIES as readonly string[]).includes(value);
}

export function isTenantId(value: string): value is TenantId {
  return value === 'voltaris' || value === 'logvia';
}
