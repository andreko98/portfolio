namespace WorkOrders.Domain;

public enum Status
{
    PendingApproval,
    Approved,
    InField,
    Completed,
    Cancelled,
}

public enum Priority
{
    P1,
    P2,
    P3,
    P4,
}

public enum SlaState
{
    OnTrack,
    AtRisk,
    Breached,
    Met,
    NotApplicable,
}

public sealed record AuditEntry(
    int Sequence,
    DateTimeOffset Timestamp,
    string Action,
    Status? FromStatus,
    Status ToStatus,
    string Actor,
    string? Note);

public sealed record WorkOrder(
    string Id,
    string Code,
    string TenantId,
    string Title,
    string Location,
    Priority Priority,
    long EstimatedCostCents,
    Status Status,
    DateTimeOffset CreatedAt,
    DateTimeOffset DueAt,
    DateTimeOffset UpdatedAt,
    DateTimeOffset? CompletedAt,
    string? ApprovedBy,
    string? TechnicianName,
    IReadOnlyList<AuditEntry> AuditLog);

public sealed record TenantConfig(
    string Id,
    string Name,
    string BrandAccent,
    string BrandSoft,
    string BrandBorder,
    long ApprovalThresholdCents,
    IReadOnlyDictionary<Priority, double> SlaHours);

public sealed record SlaEvaluation(SlaState State, double DeltaMinutes, DateTimeOffset DueAt);

public sealed record OrderSummary(
    int Total,
    int PendingApproval,
    int InField,
    int Completed,
    int Cancelled,
    int SlaBreached,
    int SlaAtRisk);

public sealed record EvaluatedOrder(WorkOrder Order, SlaEvaluation Sla);

public sealed record EvaluationResult(IReadOnlyList<EvaluatedOrder> Orders, OrderSummary Summary);
