using Xunit;
using WorkOrders.Domain;

namespace WorkOrders.Tests;

public class FsmTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);
    private readonly FixedTimeProvider _clock = new(Now);

    private static CreateOrderRequest Req(
        string tenant = "voltaris", string title = "Trocar medidor", string location = "Rua A, 100", string priority = "P2", long cost = 100_000) =>
        new(tenant, title, location, priority, cost, "user");

    private WorkOrder Created(CreateOrderRequest request)
    {
        var r = Fsm.CreateOrder(request, Now, _clock);
        Assert.IsType<OkResult<WorkOrder>>(r);
        return ((OkResult<WorkOrder>)r).Value;
    }

    private static WorkOrder MustOk(Result<WorkOrder> r)
    {
        Assert.IsType<OkResult<WorkOrder>>(r);
        return ((OkResult<WorkOrder>)r).Value;
    }

    private static string CodeOf(Result<WorkOrder> r) => Assert.IsType<ErrResult<WorkOrder>>(r).Error.Code;

    // 1
    [Fact]
    public void Cost_Equal_Threshold_Is_Approved() =>
        Assert.Equal(Status.Approved, Created(Req(cost: 250_000)).Status);

    // 2
    [Fact]
    public void Cost_Threshold_Plus_One_Is_PendingApproval() =>
        Assert.Equal(Status.PendingApproval, Created(Req(cost: 250_001)).Status);

    // 3
    [Fact]
    public void Five_Thousand_Reais_Two_Tenants_Differ()
    {
        Assert.Equal(Status.PendingApproval, Created(Req(tenant: "voltaris", cost: 500_000)).Status);
        Assert.Equal(Status.Approved, Created(Req(tenant: "logvia", cost: 500_000)).Status);
    }

    // 4
    [Theory]
    [InlineData("", "Rua", "P2", 100)]
    [InlineData("ab", "Rua", "P2", 100)]
    [InlineData("titulo-ok", "", "P2", 100)]
    [InlineData("titulo-ok", "x", "P2", 100)]
    [InlineData("titulo-ok", "Rua", "P9", 100)]
    [InlineData("titulo-ok", "Rua", "P2", 0)]
    [InlineData("titulo-ok", "Rua", "P2", -5)]
    public void Invalid_Fields(string title, string location, string priority, long cost) =>
        Assert.False(Fsm.CreateOrder(Req(title: title, location: location, priority: priority, cost: cost), Now, _clock) is OkResult<WorkOrder>);

    [Fact]
    public void Unknown_Tenant() => Assert.Equal(DomainErrorCode.TenantNotFound, CodeOf(Fsm.CreateOrder(Req(tenant: "nope"), Now, _clock)));

    // 5
    [Fact]
    public void Full_Flow_And_Audit_Order()
    {
        var o = Created(Req(cost: 999_999));
        Assert.Equal(Status.PendingApproval, o.Status);
        o = MustOk(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Approve, "mgr", Approver: "Gestor"), Now, _clock));
        o = MustOk(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Dispatch, "ops", TechnicianName: "Téc"), Now, _clock));
        o = MustOk(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Complete, "tec", Note: "laudo ok"), Now, _clock));
        Assert.Equal(Status.Completed, o.Status);
        Assert.NotNull(o.CompletedAt);
        Assert.Equal([1, 2, 3, 4], o.AuditLog.Select(a => a.Sequence).ToArray());
        Assert.Equal([Status.PendingApproval, Status.Approved, Status.InField, Status.Completed], o.AuditLog.Select(a => a.ToStatus).ToArray());
    }

    // 6
    [Fact]
    public void Short_Flow()
    {
        var o = Created(Req());
        o = MustOk(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Dispatch, "x", TechnicianName: "T"), Now, _clock));
        Assert.Equal(Status.Completed, MustOk(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Complete, "x", Note: "ok"), Now, _clock)).Status);
    }

    // 7
    [Fact]
    public void Invalid_Skip()
    {
        var o = Created(Req(cost: 999_999));
        Assert.Equal(DomainErrorCode.InvalidTransition, CodeOf(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Dispatch, "x", TechnicianName: "T"), Now, _clock)));
    }

    // 8
    [Fact]
    public void Terminal_States()
    {
        var o = Created(Req());
        o = MustOk(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Dispatch, "x", TechnicianName: "T"), Now, _clock));
        o = MustOk(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Complete, "x", Note: "ok"), Now, _clock));
        Assert.Equal(DomainErrorCode.TerminalStatus, CodeOf(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Cancel, "x", Reason: "r"), Now, _clock)));
        var cancelled = MustOk(Fsm.TransitionOrder(Created(Req()), new TransitionRequest(TransitionAction.Cancel, "x", Reason: "r"), Now, _clock));
        Assert.Equal(DomainErrorCode.TerminalStatus, CodeOf(Fsm.TransitionOrder(cancelled, new TransitionRequest(TransitionAction.Dispatch, "x", TechnicianName: "T"), Now, _clock)));
    }

    // 9
    [Fact]
    public void Required_Fields()
    {
        var pending = Created(Req(cost: 999_999));
        Assert.Equal(DomainErrorCode.ApproverRequired, CodeOf(Fsm.TransitionOrder(pending, new TransitionRequest(TransitionAction.Approve, "x"), Now, _clock)));
        var approved = Created(Req());
        Assert.Equal(DomainErrorCode.TechnicianRequired, CodeOf(Fsm.TransitionOrder(approved, new TransitionRequest(TransitionAction.Dispatch, "x"), Now, _clock)));
        var inField = MustOk(Fsm.TransitionOrder(approved, new TransitionRequest(TransitionAction.Dispatch, "x", TechnicianName: "T"), Now, _clock));
        Assert.Equal(DomainErrorCode.NoteRequired, CodeOf(Fsm.TransitionOrder(inField, new TransitionRequest(TransitionAction.Complete, "x"), Now, _clock)));
        Assert.Equal(DomainErrorCode.ReasonRequired, CodeOf(Fsm.TransitionOrder(approved, new TransitionRequest(TransitionAction.Cancel, "x"), Now, _clock)));
    }

    // 10
    [Fact]
    public void Cancel_From_Three_States()
    {
        var pending = Created(Req(cost: 999_999));
        Assert.True(Fsm.TransitionOrder(pending, new TransitionRequest(TransitionAction.Cancel, "x", Reason: "no"), Now, _clock) is OkResult<WorkOrder>);
        var approved = Created(Req());
        Assert.True(Fsm.TransitionOrder(approved, new TransitionRequest(TransitionAction.Cancel, "x", Reason: "no"), Now, _clock) is OkResult<WorkOrder>);
        var inField = MustOk(Fsm.TransitionOrder(approved, new TransitionRequest(TransitionAction.Dispatch, "x", TechnicianName: "T"), Now, _clock));
        Assert.True(Fsm.TransitionOrder(inField, new TransitionRequest(TransitionAction.Cancel, "x", Reason: "no"), Now, _clock) is OkResult<WorkOrder>);
    }

    // 11
    [Fact]
    public void DueAt_By_Priority_And_Tenant()
    {
        var p1 = Created(Req(priority: "P1"));
        var p4 = Created(Req(priority: "P4"));
        Assert.Equal(4, (p1.DueAt - p1.CreatedAt).TotalHours);
        Assert.Equal(72, (p4.DueAt - p4.CreatedAt).TotalHours);
        var logviaP1 = Created(Req(tenant: "logvia", priority: "P1"));
        Assert.Equal(6, (logviaP1.DueAt - logviaP1.CreatedAt).TotalHours);
    }

    // 14
    [Fact]
    public void Audit_Immutability()
    {
        var o = Created(Req(cost: 999_999));
        var first = o.AuditLog.ToList();
        var after = MustOk(Fsm.TransitionOrder(o, new TransitionRequest(TransitionAction.Approve, "x", Approver: "G"), Now, _clock));
        Assert.Equal(first.Count + 1, after.AuditLog.Count);
        Assert.Equal(first, after.AuditLog.Take(first.Count).ToList());
        Assert.Single(o.AuditLog); // original not mutated
    }
}
