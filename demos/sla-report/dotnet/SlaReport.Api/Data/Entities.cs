namespace SlaReport.Api.Data;

public sealed class Company
{
    public int Id { get; set; }

    public required string Name { get; set; }
}

/// <summary>Same priority names as the work-orders demo: P1 is the most urgent.</summary>
public enum Priority : byte
{
    P1 = 1,
    P2 = 2,
    P3 = 3,
    P4 = 4,
}

public sealed class WorkOrder
{
    public long Id { get; set; }

    public int CompanyId { get; set; }

    public Priority Priority { get; set; }

    /// <summary>UTC.</summary>
    public DateTime CreatedAt { get; set; }

    /// <summary>UTC. Fixed when the order is opened (created + the company's SLA hours for the priority).</summary>
    public DateTime DueAt { get; set; }

    /// <summary>UTC; null while the order is open.</summary>
    public DateTime? CompletedAt { get; set; }
}
