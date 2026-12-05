using Microsoft.EntityFrameworkCore;
using SlaReport.Api.Data;

namespace SlaReport.Api.Reports;

/// <summary>Where the per-priority counts are computed. Everything else is the same in both versions.</summary>
public enum Aggregation
{
    /// <summary>GROUP BY in SQL Server: one row per priority reaches the app.</summary>
    Database,

    /// <summary>Every order in the period reaches the app and is grouped in C#.</summary>
    Application,
}

public sealed record PriorityCounts(Priority Priority, int Orders, int Completed, int OnTime);

public sealed record SlaLine(int Orders, int Completed, int OnTime, int Late, int Open, decimal? OnTimeRate);

public sealed record SlaPriorityLine(string Priority, int Orders, int Completed, int OnTime, int Late, int Open, decimal? OnTimeRate);

public sealed record SlaReportResponse(int CompanyId, DateOnly From, DateOnly To, SlaLine Totals, IReadOnlyList<SlaPriorityLine> ByPriority);

public static class SlaReportQueries
{
    public static Task<List<PriorityCounts>> CountAsync(
        SlaDbContext db, int companyId, DateOnly from, DateOnly to, Aggregation aggregation, CancellationToken cancellationToken) =>
        aggregation == Aggregation.Database
            ? CountInDatabaseAsync(db, companyId, from, to, cancellationToken)
            : CountInApplicationAsync(db, companyId, from, to, cancellationToken);

    private static Task<List<PriorityCounts>> CountInDatabaseAsync(
        SlaDbContext db, int companyId, DateOnly from, DateOnly to, CancellationToken cancellationToken) =>
        OrdersInPeriod(db, companyId, from, to)
            .GroupBy(o => o.Priority)
            .Select(g => new PriorityCounts(
                g.Key,
                g.Count(),
                g.Count(o => o.CompletedAt != null),
                g.Count(o => o.CompletedAt != null && o.CompletedAt <= o.DueAt)))
            .ToListAsync(cancellationToken);

    private static async Task<List<PriorityCounts>> CountInApplicationAsync(
        SlaDbContext db, int companyId, DateOnly from, DateOnly to, CancellationToken cancellationToken)
    {
        var rows = await OrdersInPeriod(db, companyId, from, to)
            .Select(o => new { o.Priority, o.DueAt, o.CompletedAt })
            .ToListAsync(cancellationToken);
        return rows
            .GroupBy(o => o.Priority)
            .Select(g => new PriorityCounts(
                g.Key,
                g.Count(),
                g.Count(o => o.CompletedAt != null),
                g.Count(o => o.CompletedAt != null && o.CompletedAt <= o.DueAt)))
            .ToList();
    }

    /// <summary>Orders of the company opened from the start of <paramref name="from"/> to the end of <paramref name="to"/> (UTC).</summary>
    private static IQueryable<WorkOrder> OrdersInPeriod(SlaDbContext db, int companyId, DateOnly from, DateOnly to)
    {
        var start = from.ToDateTime(TimeOnly.MinValue);
        if (to == DateOnly.MaxValue)
        {
            // The last representable day has no next midnight to use as the exclusive end.
            return db.WorkOrders.AsNoTracking()
                .Where(o => o.CompanyId == companyId && o.CreatedAt >= start);
        }

        var end = to.AddDays(1).ToDateTime(TimeOnly.MinValue);
        return db.WorkOrders.AsNoTracking()
            .Where(o => o.CompanyId == companyId && o.CreatedAt >= start && o.CreatedAt < end);
    }

    /// <summary>Same for both versions: every priority listed (zeros included), totals and rates from the counts.</summary>
    public static SlaReportResponse Build(int companyId, DateOnly from, DateOnly to, IReadOnlyCollection<PriorityCounts> counts)
    {
        var byPriority = Enum.GetValues<Priority>()
            .Select(priority =>
            {
                var c = counts.SingleOrDefault(c => c.Priority == priority) ?? new PriorityCounts(priority, 0, 0, 0);
                var line = Line(c.Orders, c.Completed, c.OnTime);
                return new SlaPriorityLine(
                    priority.ToString(), line.Orders, line.Completed, line.OnTime, line.Late, line.Open, line.OnTimeRate);
            })
            .ToList();
        var totals = Line(counts.Sum(c => c.Orders), counts.Sum(c => c.Completed), counts.Sum(c => c.OnTime));
        return new SlaReportResponse(companyId, from, to, totals, byPriority);
    }

    private static SlaLine Line(int orders, int completed, int onTime) => new(
        orders,
        completed,
        onTime,
        completed - onTime,
        orders - completed,
        completed == 0 ? null : Math.Round((decimal)onTime / completed, 4));
}
