using Xunit;
using WorkOrders.Domain;

namespace WorkOrders.Tests;

public class SeedAndCodeTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Seed_Audit_Trail_Follows_The_Rules()
    {
        foreach (var order in Seed.CreateSeed(Now))
        {
            var log = order.AuditLog;
            Assert.Equal("created", log[0].Action);
            Assert.Equal(order.Status, log[^1].ToStatus);
            Assert.Equal(Enumerable.Range(1, log.Count), log.Select(e => e.Sequence));
            for (var i = 1; i < log.Count; i++)
            {
                Assert.Equal(log[i - 1].ToStatus, log[i].FromStatus);
                Assert.True(log[i].Timestamp >= log[i - 1].Timestamp);
            }
            Assert.True(log[^1].Timestamp <= Now);
        }
    }

    [Fact]
    public void Seed_Approval_Happens_Only_Above_The_Tenant_Threshold()
    {
        foreach (var order in Seed.CreateSeed(Now))
        {
            var threshold = Tenants.Find(order.TenantId)!.ApprovalThresholdCents;
            var approved = order.AuditLog.Any(e => e.Action == "approve");
            var needsApproval = order.EstimatedCostCents > threshold;
            Assert.Equal(needsApproval && order.Status != Status.PendingApproval, approved);
        }
    }

    [Fact]
    public void Seed_Is_Translated()
    {
        var pt = Seed.CreateSeed(Now, "pt");
        var en = Seed.CreateSeed(Now, "en");
        Assert.Equal(pt.Select(o => o.Code), en.Select(o => o.Code));
        Assert.NotEqual(pt[0].Title, en[0].Title);
    }

    [Fact]
    public void Codes_Are_Sequential_Per_Tenant()
    {
        foreach (var tenant in Tenants.All)
        {
            var codes = Seed.CreateSeed(Now).Where(o => o.TenantId == tenant.Id).Select(o => o.Code);
            Assert.Equal(["OS-1001", "OS-1002", "OS-1003", "OS-1004", "OS-1005", "OS-1006"], codes);
        }
    }

    [Fact]
    public void NextCode_Continues_After_The_Highest_And_Ignores_Foreign_Codes()
    {
        Assert.Equal("OS-1001", Fsm.NextCode([]));
        var seed = Seed.CreateSeed(Now).Where(o => o.TenantId == Tenants.Voltaris).ToList();
        Assert.Equal("OS-1007", Fsm.NextCode(seed));
        Assert.Equal("OS-1007", Fsm.NextCode([.. seed, seed[0] with { Code = "legacy-99999" }]));
    }

    [Fact]
    public void CreateOrder_Uses_The_Next_Code()
    {
        var seed = Seed.CreateSeed(Now).Where(o => o.TenantId == Tenants.Logvia).ToList();
        var request = new CreateOrderRequest(Tenants.Logvia, "Trocar lâmpadas do galpão", "Galpão 3", "P3", 50_000, "Central");
        var created = Assert.IsType<OkResult<WorkOrder>>(Fsm.CreateOrder(request, Now, existing: seed));
        Assert.Equal("OS-1007", created.Value.Code);
    }
}
