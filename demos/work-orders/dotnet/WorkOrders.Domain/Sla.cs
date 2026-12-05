namespace WorkOrders.Domain;

public static class Sla
{
    public const double AtRiskFraction = 0.25;

    public static SlaEvaluation EvaluateSla(WorkOrder order, DateTimeOffset now)
    {
        var dueAt = order.DueAt;
        if (order.Status == Status.Cancelled) return new SlaEvaluation(SlaState.NotApplicable, 0, dueAt);
        if (order.Status == Status.Completed)
        {
            // frozen after completion; doesn't become Breached as the clock advances
            var completedAt = order.CompletedAt ?? now;
            var delta = (completedAt - dueAt).TotalMinutes;
            return new SlaEvaluation(delta <= 0 ? SlaState.Met : SlaState.Breached, delta, dueAt);
        }

        var activeDelta = (now - dueAt).TotalMinutes; // positive = past due
        if (activeDelta > 0) return new SlaEvaluation(SlaState.Breached, activeDelta, dueAt);

        var remaining = -activeDelta;
        var total = SlaTotalMinutes(order);
        if (total > 0 && remaining <= total * AtRiskFraction) return new SlaEvaluation(SlaState.AtRisk, activeDelta, dueAt);
        return new SlaEvaluation(SlaState.OnTrack, activeDelta, dueAt);
    }

    public static EvaluationResult EvaluateOrders(IEnumerable<WorkOrder> orders, DateTimeOffset now)
    {
        var list = orders.ToList();
        var evaluated = list.Select(o => new EvaluatedOrder(o, EvaluateSla(o, now))).ToList();
        var summary = new OrderSummary(
            evaluated.Count,
            evaluated.Count(e => e.Order.Status == Status.PendingApproval),
            evaluated.Count(e => e.Order.Status == Status.InField),
            evaluated.Count(e => e.Order.Status == Status.Completed),
            evaluated.Count(e => e.Order.Status == Status.Cancelled),
            evaluated.Count(e => e.Sla.State == SlaState.Breached),
            evaluated.Count(e => e.Sla.State == SlaState.AtRisk));
        return new EvaluationResult(evaluated, summary);
    }

    private static double SlaTotalMinutes(WorkOrder order)
    {
        var tenant = Tenants.Find(order.TenantId);
        var hours = tenant is not null && tenant.SlaHours.TryGetValue(order.Priority, out var h) ? h : 0;
        return hours * 60;
    }
}
