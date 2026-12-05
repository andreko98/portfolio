namespace WorkOrders.Domain;

public enum TransitionAction
{
    Approve,
    Cancel,
    Dispatch,
    Complete,
}

public sealed record CreateOrderRequest(
    string TenantId,
    string Title,
    string Location,
    string Priority,
    long EstimatedCostCents,
    string Actor);

public sealed record TransitionRequest(
    TransitionAction Action,
    string Actor,
    string? Approver = null,
    string? TechnicianName = null,
    string? Note = null,
    string? Reason = null);

public static class Fsm
{
    public const int TitleMin = 3;
    public const int TitleMax = 80;
    public const int LocationMin = 2;
    public const int LocationMax = 60;
    public const int NameMax = 60;
    public const int NoteMax = 200;

    public static bool IsTerminal(Status status) => status is Status.Completed or Status.Cancelled;

    public static Result<WorkOrder> CreateOrder(
        CreateOrderRequest request,
        DateTimeOffset now,
        TimeProvider? clock = null,
        string? id = null,
        IReadOnlyCollection<WorkOrder>? existing = null)
    {
        var nowValue = clock?.GetUtcNow() ?? now;
        var valid = ValidateOrderFields(request.Title, request.Location, request.Priority, request.EstimatedCostCents, request.TenantId);
        if (valid is ErrResult<ValidFields> invalid) return Result<WorkOrder>.Err(invalid.Error.Code, invalid.Error.MessageKey, invalid.Error.Params);

        var fields = ((OkResult<ValidFields>)valid).Value;
        if ((request.Actor ?? string.Empty).Trim().Length > NameMax) return TooLong();
        var tenant = Tenants.Find(fields.TenantId)!;
        var status = request.EstimatedCostCents > tenant.ApprovalThresholdCents ? Status.PendingApproval : Status.Approved;
        var sla = Tenants.SlaHours(tenant, fields.Priority);
        var dueAt = nowValue.AddHours(sla);
        var actor = string.IsNullOrWhiteSpace(request.Actor) ? "system" : request.Actor.Trim();
        var orderId = id ?? Guid.NewGuid().ToString();

        var order = new WorkOrder(
            orderId,
            NextCode(existing ?? []),
            tenant.Id,
            fields.Title,
            fields.Location,
            fields.Priority,
            request.EstimatedCostCents,
            status,
            nowValue,
            dueAt,
            nowValue,
            null,
            null,
            null,
            [new AuditEntry(1, nowValue, "created", null, status, actor, null)]);
        return Result<WorkOrder>.Ok(order);
    }

    public static Result<WorkOrder> TransitionOrder(WorkOrder order, TransitionRequest request, DateTimeOffset now, TimeProvider? clock = null)
    {
        var nowValue = clock?.GetUtcNow() ?? now;
        if (IsTerminal(order.Status))
        {
            return Result<WorkOrder>.Err(DomainErrorCode.TerminalStatus, "error.TERMINAL_STATUS", new Dictionary<string, string> { ["status"] = order.Status.ToString() });
        }
        // The order comes back from the client (localStorage): its status must match its own history.
        if (!IsConsistent(order)) return Result<WorkOrder>.Err(DomainErrorCode.InconsistentOrder, "error.INCONSISTENT_ORDER");
        if (TooLong(request.Actor, NameMax) || TooLong(request.Approver, NameMax) || TooLong(request.TechnicianName, NameMax)
            || TooLong(request.Note, NoteMax) || TooLong(request.Reason, NoteMax))
        {
            return TooLong();
        }

        var actor = string.IsNullOrWhiteSpace(request.Actor) ? "unknown" : request.Actor.Trim();
        var from = order.Status;

        switch (order.Status)
        {
            case Status.PendingApproval:
                if (request.Action == TransitionAction.Approve)
                {
                    var approver = (request.Approver ?? string.Empty).Trim();
                    if (approver.Length == 0) return Result<WorkOrder>.Err(DomainErrorCode.ApproverRequired, "error.APPROVER_REQUIRED");
                    return Result<WorkOrder>.Ok(AppendAudit(order with { Status = Status.Approved, ApprovedBy = approver, UpdatedAt = nowValue }, "approve", Status.Approved, actor, nowValue, from, approver));
                }
                if (request.Action == TransitionAction.Cancel) return Cancel(order, request, nowValue, actor, from);
                return InvalidTransition(from, request.Action);

            case Status.Approved:
                if (request.Action == TransitionAction.Dispatch)
                {
                    var technician = (request.TechnicianName ?? string.Empty).Trim();
                    if (technician.Length == 0) return Result<WorkOrder>.Err(DomainErrorCode.TechnicianRequired, "error.TECHNICIAN_REQUIRED");
                    return Result<WorkOrder>.Ok(AppendAudit(order with { Status = Status.InField, TechnicianName = technician, UpdatedAt = nowValue }, "dispatch", Status.InField, actor, nowValue, from, technician));
                }
                if (request.Action == TransitionAction.Cancel) return Cancel(order, request, nowValue, actor, from);
                return InvalidTransition(from, request.Action);

            case Status.InField:
                if (request.Action == TransitionAction.Complete)
                {
                    var note = (request.Note ?? string.Empty).Trim();
                    if (note.Length == 0) return Result<WorkOrder>.Err(DomainErrorCode.NoteRequired, "error.NOTE_REQUIRED");
                    return Result<WorkOrder>.Ok(AppendAudit(order with { Status = Status.Completed, CompletedAt = nowValue, UpdatedAt = nowValue }, "complete", Status.Completed, actor, nowValue, from, note));
                }
                if (request.Action == TransitionAction.Cancel) return Cancel(order, request, nowValue, actor, from);
                return InvalidTransition(from, request.Action);

            default:
                return InvalidTransition(from, request.Action);
        }
    }

    private static Result<WorkOrder> Cancel(WorkOrder order, TransitionRequest request, DateTimeOffset now, string actor, Status from)
    {
        var reason = (request.Reason ?? string.Empty).Trim();
        if (reason.Length == 0) return Result<WorkOrder>.Err(DomainErrorCode.ReasonRequired, "error.REASON_REQUIRED");
        return Result<WorkOrder>.Ok(AppendAudit(order with { Status = Status.Cancelled, UpdatedAt = now }, "cancel", Status.Cancelled, actor, now, from, reason));
    }

    private static bool TooLong(string? value, int max) => (value ?? string.Empty).Trim().Length > max;

    private static Result<WorkOrder> TooLong() => Result<WorkOrder>.Err(DomainErrorCode.TextTooLong, "error.TEXT_TOO_LONG");

    private static bool IsAllowed(Status? from, Status to) => (from, to) switch
    {
        (null, Status.PendingApproval or Status.Approved) => true,
        (Status.PendingApproval, Status.Approved or Status.Cancelled) => true,
        (Status.Approved, Status.InField or Status.Cancelled) => true,
        (Status.InField, Status.Completed or Status.Cancelled) => true,
        _ => false,
    };

    /// <summary>
    /// True when the audit trail is a valid path through the state machine that starts as the
    /// tenant's approval limit dictates and ends in the order's current status.
    /// </summary>
    public static bool IsConsistent(WorkOrder order)
    {
        var log = order.AuditLog;
        var tenant = Tenants.Find(order.TenantId);
        if (tenant is null || log.Count == 0) return false;
        var expectedStart = order.EstimatedCostCents > tenant.ApprovalThresholdCents ? Status.PendingApproval : Status.Approved;
        if (log[0].FromStatus is not null || log[0].ToStatus != expectedStart) return false;
        for (var i = 0; i < log.Count; i++)
        {
            if (log[i].Sequence != i + 1 || !IsAllowed(log[i].FromStatus, log[i].ToStatus)) return false;
            if (i > 0 && log[i].FromStatus != log[i - 1].ToStatus) return false;
        }
        return log[^1].ToStatus == order.Status;
    }

    private static Result<WorkOrder> InvalidTransition(Status from, TransitionAction action) =>
        Result<WorkOrder>.Err(DomainErrorCode.InvalidTransition, "error.INVALID_TRANSITION", new Dictionary<string, string> { ["from"] = from.ToString(), ["action"] = action.ToString() });

    private static WorkOrder AppendAudit(WorkOrder order, string action, Status to, string actor, DateTimeOffset now, Status? from, string? note)
    {
        var entries = order.AuditLog.ToList();
        entries.Add(new AuditEntry(entries.Count + 1, now, action, from, to, actor, note));
        return order with { AuditLog = entries };
    }

    public sealed record ValidFields(string Title, string Location, Priority Priority, string TenantId);

    public static Result<ValidFields> ValidateOrderFields(string title, string location, string priority, long estimatedCostCents, string tenantId)
    {
        var t = (title ?? string.Empty).Trim();
        if (t.Length < TitleMin || t.Length > TitleMax) return Result<ValidFields>.Err(DomainErrorCode.InvalidTitle, "error.INVALID_TITLE");
        var l = (location ?? string.Empty).Trim();
        if (l.Length < LocationMin || l.Length > LocationMax) return Result<ValidFields>.Err(DomainErrorCode.InvalidLocation, "error.INVALID_LOCATION");
        if (!Enum.TryParse<Priority>((priority ?? string.Empty).Trim(), ignoreCase: false, out var parsedPriority) || !Enum.IsDefined(parsedPriority))
            return Result<ValidFields>.Err(DomainErrorCode.InvalidPriority, "error.INVALID_PRIORITY");
        if (estimatedCostCents <= 0) return Result<ValidFields>.Err(DomainErrorCode.InvalidCost, "error.INVALID_COST");
        var tenant = Tenants.Find(tenantId ?? string.Empty);
        if (tenant is null) return Result<ValidFields>.Err(DomainErrorCode.TenantNotFound, "error.TENANT_NOT_FOUND");
        return Result<ValidFields>.Ok(new ValidFields(t, l, parsedPriority, tenant.Id));
    }

    public const int FirstCode = 1001;

    /// <summary>Next sequential code (OS-1001, OS-1002…) within the tenant's existing orders.</summary>
    public static string NextCode(IEnumerable<WorkOrder> existing)
    {
        var highest = existing
            .Select(o => o.Code.StartsWith("OS-", StringComparison.Ordinal) && int.TryParse(o.Code.AsSpan(3), out var n) ? n : 0)
            .DefaultIfEmpty(0)
            .Max();
        return $"OS-{Math.Max(highest + 1, FirstCode)}";
    }
}
