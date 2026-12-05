using System.Data;
using Microsoft.Data.SqlClient;
using SlaReport.Api.Data;

namespace SlaReport.Tests;

/// <summary>
/// Fictional, deterministic work orders: the same seed gives the same rows on every machine.
/// 3 companies, 40,000 orders each, opened during 2026.
/// </summary>
public static class Dataset
{
    public const ulong Seed = 20261205;

    public const int OrdersPerCompany = 40_000;

    public static readonly IReadOnlyList<Company> Companies =
    [
        new() { Id = 1, Name = "Aurora Energia" },
        new() { Id = 2, Name = "Boreal Utilities" },
        new() { Id = 3, Name = "Cerrado Redes" },
    ];

    /// <summary>SLA hours for P1..P4, per company.</summary>
    public static readonly IReadOnlyDictionary<int, int[]> SlaHours = new Dictionary<int, int[]>
    {
        [1] = [4, 8, 24, 72],
        [2] = [2, 6, 12, 48],
        [3] = [8, 24, 48, 120],
    };

    public static IReadOnlyList<WorkOrder> WorkOrders { get; } = Generate();

    private static List<WorkOrder> Generate()
    {
        var random = new SplitMix64(Seed);
        var yearStart = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        const int secondsInYear = 365 * 24 * 3600;
        var orders = new List<WorkOrder>(Companies.Count * OrdersPerCompany);
        foreach (var company in Companies)
        {
            for (var i = 0; i < OrdersPerCompany; i++)
            {
                var createdAt = yearStart.AddSeconds(random.NextInt(secondsInYear));
                var priority = PickPriority(random.NextDouble());
                var slaHours = SlaHours[company.Id][(int)priority - 1];
                DateTime? completedAt = null;
                if (random.NextDouble() < 0.9)
                {
                    // Between 20% and 160% of the SLA: some orders finish late.
                    var factor = 0.2 + random.NextDouble() * 1.4;
                    completedAt = createdAt.AddSeconds(Math.Round(slaHours * 3600 * factor));
                }

                orders.Add(new WorkOrder
                {
                    CompanyId = company.Id,
                    Priority = priority,
                    CreatedAt = createdAt,
                    DueAt = createdAt.AddHours(slaHours),
                    CompletedAt = completedAt,
                });
            }
        }

        return orders;
    }

    private static Priority PickPriority(double value) => value switch
    {
        < 0.10 => Priority.P1,
        < 0.30 => Priority.P2,
        < 0.70 => Priority.P3,
        _ => Priority.P4,
    };

    public static async Task SeedAsync(string connectionString)
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();
        foreach (var company in Companies)
        {
            await using var insert = new SqlCommand("INSERT INTO Companies (Id, Name) VALUES (@id, @name)", connection);
            insert.Parameters.AddWithValue("@id", company.Id);
            insert.Parameters.AddWithValue("@name", company.Name);
            await insert.ExecuteNonQueryAsync();
        }

        var table = new DataTable();
        table.Columns.Add("CompanyId", typeof(int));
        table.Columns.Add("Priority", typeof(byte));
        table.Columns.Add("CreatedAt", typeof(DateTime));
        table.Columns.Add("DueAt", typeof(DateTime));
        table.Columns.Add(new DataColumn("CompletedAt", typeof(DateTime)) { AllowDBNull = true });
        foreach (var order in WorkOrders)
        {
            table.Rows.Add(order.CompanyId, (byte)order.Priority, order.CreatedAt, order.DueAt, (object?)order.CompletedAt ?? DBNull.Value);
        }

        using var bulk = new SqlBulkCopy(connection) { DestinationTableName = "WorkOrders", BatchSize = 10_000, BulkCopyTimeout = 120 };
        foreach (DataColumn column in table.Columns)
        {
            bulk.ColumnMappings.Add(column.ColumnName, column.ColumnName);
        }

        await bulk.WriteToServerAsync(table);
    }

    /// <summary>Counts computed in memory from the generated rows, without EF Core or SQL: the test oracle.</summary>
    public static IReadOnlyDictionary<Priority, (int Orders, int Completed, int OnTime)> Expected(int companyId, DateOnly from, DateOnly to)
    {
        var start = from.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var end = to.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var inPeriod = WorkOrders.Where(o => o.CompanyId == companyId && o.CreatedAt >= start && o.CreatedAt < end).ToList();
        return Enum.GetValues<Priority>().ToDictionary(
            p => p,
            p => (
                inPeriod.Count(o => o.Priority == p),
                inPeriod.Count(o => o.Priority == p && o.CompletedAt is not null),
                inPeriod.Count(o => o.Priority == p && o.CompletedAt is not null && o.CompletedAt <= o.DueAt)));
    }

    /// <summary>SplitMix64: tiny, fast and identical on every platform.</summary>
    private sealed class SplitMix64(ulong seed)
    {
        private ulong _state = seed;

        private ulong Next()
        {
            var z = _state += 0x9E3779B97F4A7C15;
            z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9;
            z = (z ^ (z >> 27)) * 0x94D049BB133111EB;
            return z ^ (z >> 31);
        }

        public double NextDouble() => (Next() >> 11) * (1.0 / (1UL << 53));

        public int NextInt(int maxExclusive) => (int)(Next() % (ulong)maxExclusive);
    }
}
