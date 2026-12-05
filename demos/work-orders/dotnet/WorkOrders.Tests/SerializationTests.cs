using System.Text.Json;
using WorkOrders.Domain;
using WorkOrders.Wasm;
using Xunit;

namespace WorkOrders.Tests;

public class SerializationTests
{
    // round-trip in WorkOrdersJsonContext (PublishTrimmed compatibility)
    [Fact]
    public void RoundTrip_WorkOrder()
    {
        var order = Seed.CreateSeed(new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero)).First();
        var json = JsonSerializer.Serialize(order, WorkOrdersJsonContext.Default.WorkOrder);
        var back = JsonSerializer.Deserialize(json, WorkOrdersJsonContext.Default.WorkOrder);
        Assert.NotNull(back);
        Assert.Equal(order.Id, back.Id);
        Assert.Equal(order.Code, back.Code);
        Assert.Equal(order.TenantId, back.TenantId);
        Assert.Equal(order.Title, back.Title);
        Assert.Equal(order.Priority, back.Priority);
        Assert.Equal(order.Status, back.Status);
        Assert.Equal(order.EstimatedCostCents, back.EstimatedCostCents);
        Assert.Equal(order.CreatedAt, back.CreatedAt);
        Assert.Equal(order.DueAt, back.DueAt);
        Assert.Equal(order.AuditLog.Count, back.AuditLog.Count);
        Assert.Equal(order.AuditLog[0].Action, back.AuditLog[0].Action);
    }

    [Fact]
    public void RoundTrip_Tenants()
    {
        var tenants = JsonSerializer.Serialize(Tenants.All, WorkOrdersJsonContext.Default.IReadOnlyListTenantConfig);
        var tenantsBack = JsonSerializer.Deserialize(tenants, WorkOrdersJsonContext.Default.IReadOnlyListTenantConfig);
        Assert.NotNull(tenantsBack);
        Assert.Equal(Tenants.All.Count, tenantsBack.Count);
        Assert.Equal(Tenants.All[0].Id, tenantsBack[0].Id);
        Assert.Equal(Tenants.All[0].SlaHours[Priority.P1], tenantsBack[0].SlaHours[Priority.P1]);
        Assert.Equal(Tenants.All[1].ApprovalThresholdCents, tenantsBack[1].ApprovalThresholdCents);
    }
}
