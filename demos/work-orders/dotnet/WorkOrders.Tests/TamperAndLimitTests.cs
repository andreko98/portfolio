using Xunit;
using WorkOrders.Domain;

namespace WorkOrders.Tests;

public class TamperAndLimitTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);

    private static WorkOrder Pending() =>
        Seed.CreateSeed(Now).First(o => o.TenantId == Tenants.Voltaris && o.Status == Status.PendingApproval);

    private static string CodeOf(Result<WorkOrder> result) => Assert.IsType<ErrResult<WorkOrder>>(result).Error.Code;

    [Fact]
    public void Every_Seed_Order_Is_Consistent() =>
        Assert.All(Seed.CreateSeed(Now), order => Assert.True(Fsm.IsConsistent(order)));

    [Fact]
    public void Status_Edited_Outside_The_Engine_Is_Rejected()
    {
        // localStorage edited: PendingApproval → Approved without an approval in the trail.
        var tampered = Pending() with { Status = Status.Approved };
        var result = Fsm.TransitionOrder(tampered, new TransitionRequest(TransitionAction.Dispatch, "x", TechnicianName: "Equipe"), Now);
        Assert.Equal(DomainErrorCode.InconsistentOrder, CodeOf(result));
    }

    [Fact]
    public void Cost_Lowered_Below_The_Limit_After_Opening_Is_Rejected()
    {
        var tampered = Pending() with { EstimatedCostCents = 1_000 };
        Assert.False(Fsm.IsConsistent(tampered));
    }

    [Fact]
    public void Audit_Trail_With_A_Skipped_Step_Is_Rejected()
    {
        var order = Pending();
        var skipped = new AuditEntry(2, Now, "dispatch", Status.PendingApproval, Status.InField, "x", null);
        var tampered = order with { Status = Status.InField, AuditLog = [.. order.AuditLog, skipped] };
        Assert.False(Fsm.IsConsistent(tampered));
    }

    [Theory]
    [InlineData(TransitionAction.Approve, 61, 0)]
    [InlineData(TransitionAction.Cancel, 0, 201)]
    public void Texts_Over_The_Limit_Are_Rejected(TransitionAction action, int nameLength, int noteLength)
    {
        var request = new TransitionRequest(
            action,
            "x",
            Approver: new string('a', Math.Max(nameLength, 1)),
            Reason: new string('r', Math.Max(noteLength, 1)));
        Assert.Equal(DomainErrorCode.TextTooLong, CodeOf(Fsm.TransitionOrder(Pending(), request, Now)));
    }

    [Fact]
    public void Texts_At_The_Limit_Are_Accepted()
    {
        var request = new TransitionRequest(TransitionAction.Approve, new string('a', Fsm.NameMax), Approver: new string('a', Fsm.NameMax));
        Assert.IsType<OkResult<WorkOrder>>(Fsm.TransitionOrder(Pending(), request, Now));
    }
}
