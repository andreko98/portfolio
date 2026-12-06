using System.Diagnostics;
using Microsoft.Data.SqlClient;

namespace SlaReport.Tests;

/// <summary>
/// A database with a unique name on the server given in SLA_SQL_CONNECTION, dropped on dispose.
/// Locally that is LocalDB; in CI a SQL Server 2025 Enterprise Developer container.
/// </summary>
public sealed class TestDatabase : IAsyncDisposable
{
    public const string ServerVariable = "SLA_SQL_CONNECTION";

    private readonly string _master;

    private TestDatabase(string master, string name, string connectionString)
    {
        _master = master;
        Name = name;
        ConnectionString = connectionString;
    }

    public string Name { get; }

    public string ConnectionString { get; }

    public static async Task<TestDatabase> CreateAsync(string purpose)
    {
        var server = Environment.GetEnvironmentVariable(ServerVariable);
        if (string.IsNullOrWhiteSpace(server))
        {
            throw new InvalidOperationException(
                $"Set {ServerVariable} to a SQL Server connection string without a database, " +
                @"for example Server=(localdb)\MSSQLLocalDB;Integrated Security=true;TrustServerCertificate=true");
        }

        var master = new SqlConnectionStringBuilder(server) { InitialCatalog = "master" }.ConnectionString;
        var name = $"sla_{purpose}_{Guid.NewGuid():N}";
        await WaitForServerAsync(master);
        await ExecuteAsync(master, $"CREATE DATABASE [{name}]");
        var connectionString = new SqlConnectionStringBuilder(server) { InitialCatalog = name }.ConnectionString;
        return new TestDatabase(master, name, connectionString);
    }

    public async ValueTask DisposeAsync()
    {
        SqlConnection.ClearAllPools();
        await ExecuteAsync(_master, $"ALTER DATABASE [{Name}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{Name}];");
    }

    /// <summary>A CI service container accepts connections some seconds after it starts.</summary>
    private static async Task WaitForServerAsync(string master)
    {
        var clock = Stopwatch.StartNew();
        while (true)
        {
            try
            {
                await ExecuteAsync(master, "SELECT 1");
                return;
            }
            catch (SqlException) when (clock.Elapsed < TimeSpan.FromSeconds(120))
            {
                await Task.Delay(TimeSpan.FromSeconds(2));
            }
        }
    }

    private static async Task ExecuteAsync(string connectionString, string sql)
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();
        await using var command = new SqlCommand(sql, connection) { CommandTimeout = 120 };
        await command.ExecuteNonQueryAsync();
    }
}
