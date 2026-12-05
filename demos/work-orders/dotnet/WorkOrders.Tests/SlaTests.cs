using Xunit;
using WorkOrders.Domain;

namespace WorkOrders.Tests;

public class SlaTests
{
    private static WorkOrder Order(Status status = Status.Approved, DateTimeOffset? completedAt = null, Priority priority = Priority.P1) => new(
        "o", "OS-1", "voltaris", "X", "Y", priority, 100, status,
        new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero),
        new DateTimeOffset(2026, 12, 1, 16, 0, 0, TimeSpan.Zero), // +4h P1
        new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero),
        completedAt, null, null, []);

    // 12
    [Fact]
    public void OnTrack() =>
        Assert.Equal(SlaState.OnTrack, Sla.EvaluateSla(Order(), new DateTimeOffset(2026, 12, 1, 12, 30, 0, TimeSpan.Zero)).State);

    [Fact]
    public void AtRisk_25Percent()
    {
        Assert.Equal(SlaState.AtRisk, Sla.EvaluateSla(Order(), new DateTimeOffset(2026, 12, 1, 15, 0, 0, TimeSpan.Zero)).State); // 1h left = 25%
        Assert.Equal(SlaState.OnTrack, Sla.EvaluateSla(Order(), new DateTimeOffset(2026, 12, 1, 14, 0, 0, TimeSpan.Zero)).State); // 2h left
    }

    [Fact]
    public void Breached_DueAt_Plus_1_Min()
    {
        var r = Sla.EvaluateSla(Order(), new DateTimeOffset(2026, 12, 1, 16, 1, 0, TimeSpan.Zero));
        Assert.Equal(SlaState.Breached, r.State);
        Assert.Equal(1, r.DeltaMinutes);
    }

    [Fact]
    public void Cancelled_NotApplicable() =>
        Assert.Equal(SlaState.NotApplicable, Sla.EvaluateSla(Order(Status.Cancelled), new DateTimeOffset(2026, 12, 2, 0, 0, 0, TimeSpan.Zero)).State);

    // 13 frozen
    [Fact]
    public void Completed_Frozen_Met_Breached()
    {
        var met = Order(Status.Completed, new DateTimeOffset(2026, 12, 1, 15, 0, 0, TimeSpan.Zero));
        Assert.Equal(SlaState.Met, Sla.EvaluateSla(met, new DateTimeOffset(2026, 12, 2, 0, 0, 0, TimeSpan.Zero)).State);
        Assert.Equal(SlaState.Met, Sla.EvaluateSla(met, new DateTimeOffset(2026, 12, 9, 0, 0, 0, TimeSpan.Zero)).State);
        var breached = Order(Status.Completed, new DateTimeOffset(2026, 12, 1, 16, 30, 0, TimeSpan.Zero));
        Assert.Equal(SlaState.Breached, Sla.EvaluateSla(breached, new DateTimeOffset(2026, 12, 1, 16, 30, 0, TimeSpan.Zero)).State);
        Assert.Equal(SlaState.Breached, Sla.EvaluateSla(breached, new DateTimeOffset(2026, 12, 9, 0, 0, 0, TimeSpan.Zero)).State);
    }

    // 15
    [Fact]
    public void CreateSeed_Deterministic_Valid_Both_Tenants()
    {
        var now = new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);
        var a = Seed.CreateSeed(now);
        var b = Seed.CreateSeed(now);
        Assert.Equal(a.Count, b.Count);
        Assert.Equal(a[0].Id, b[0].Id);
        Assert.Equal(a[^1].Title, b[^1].Title);
        Assert.Equal(12, a.Count);
        Assert.Equal(6, a.Count(o => o.TenantId == "voltaris"));
        Assert.Equal(6, a.Count(o => o.TenantId == "logvia"));
        foreach (var o in a) Assert.True(o.CreatedAt < o.DueAt);
    }

    [Theory]
    [InlineData("voltaris")]
    [InlineData("logvia")]
    public void CreateSeed_States(string tenantId)
    {
        var now = new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);
        var orders = Seed.CreateSeed(now).Where(o => o.TenantId == tenantId).ToList();
        Assert.Contains(orders, o => o.Status == Status.PendingApproval);
        Assert.Contains(orders, o => o.Status == Status.Approved);
        Assert.Contains(orders, o => o.Status == Status.Completed);
        var states = orders.Select(o => Sla.EvaluateSla(o, now).State).ToList();
        Assert.Contains(SlaState.OnTrack, states);
        Assert.Contains(SlaState.AtRisk, states);
        Assert.Contains(SlaState.Breached, states);
        Assert.Contains(SlaState.Met, states);
    }
}
