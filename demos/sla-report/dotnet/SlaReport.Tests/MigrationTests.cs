using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace SlaReport.Tests;

public sealed partial class MigrationTests
{
    /// <summary>Path to the script from `dotnet ef migrations script --idempotent` (set by npm run verify:api).</summary>
    public const string ScriptVariable = "SLA_IDEMPOTENT_SCRIPT";

    [Fact]
    public async Task Idempotent_script_applies_to_an_empty_database_and_a_second_run_changes_nothing()
    {
        await using var database = await TestDatabase.CreateAsync("migrate");
        var script = await LoadScriptAsync(database.ConnectionString);

        await ApplyAsync(database.ConnectionString, script);
        var afterFirstRun = await SnapshotAsync(database.ConnectionString);
        await ApplyAsync(database.ConnectionString, script);
        var afterSecondRun = await SnapshotAsync(database.ConnectionString);

        Assert.Contains("table Companies", afterFirstRun);
        Assert.Contains("table WorkOrders", afterFirstRun);
        Assert.Contains("index WorkOrders.IX_WorkOrders_CompanyId_CreatedAt: CompanyId, CreatedAt include CompletedAt, DueAt, Priority", afterFirstRun);
        Assert.Single(afterFirstRun, line => line.StartsWith("migration ", StringComparison.Ordinal));
        Assert.Equal(afterFirstRun, afterSecondRun);
    }

    private static async Task<string> LoadScriptAsync(string connectionString)
    {
        var path = Environment.GetEnvironmentVariable(ScriptVariable);
        if (!string.IsNullOrEmpty(path))
        {
            return await File.ReadAllTextAsync(path);
        }

        // Same generator the CLI uses, for runs outside npm run verify:api.
        await using var context = ApiFixture.CreateContext(connectionString);
        return context.GetService<IMigrator>().GenerateScript(options: MigrationsSqlGenerationOptions.Idempotent);
    }

    private static async Task ApplyAsync(string connectionString, string script)
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();
        foreach (var batch in GoSeparator().Split(script).Where(b => !string.IsNullOrWhiteSpace(b)))
        {
            await using var command = new SqlCommand(batch, connection);
            await command.ExecuteNonQueryAsync();
        }
    }

    /// <summary>Tables, columns, indexes and applied migrations, one line each, sorted.</summary>
    private static async Task<List<string>> SnapshotAsync(string connectionString)
    {
        const string sql = """
            SELECT 'table ' + t.name FROM sys.tables t
            UNION ALL
            SELECT 'column ' + t.name + '.' + c.name + ' ' + ty.name + '(' + CAST(c.max_length AS varchar(10)) + ','
                + CAST(c.precision AS varchar(10)) + ',' + CAST(c.scale AS varchar(10)) + ')'
                + CASE WHEN c.is_nullable = 1 THEN ' null' ELSE ' not null' END
                + CASE WHEN c.is_identity = 1 THEN ' identity' ELSE '' END
            FROM sys.tables t JOIN sys.columns c ON c.object_id = t.object_id JOIN sys.types ty ON ty.user_type_id = c.user_type_id
            UNION ALL
            SELECT 'index ' + t.name + '.' + i.name + ': '
                + (SELECT STRING_AGG(col.name, ', ') WITHIN GROUP (ORDER BY ic.key_ordinal) FROM sys.index_columns ic
                   JOIN sys.columns col ON col.object_id = ic.object_id AND col.column_id = ic.column_id
                   WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0)
                + ISNULL(' include ' + (SELECT STRING_AGG(col.name, ', ') WITHIN GROUP (ORDER BY col.name) FROM sys.index_columns ic
                   JOIN sys.columns col ON col.object_id = ic.object_id AND col.column_id = ic.column_id
                   WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 1), '')
            FROM sys.indexes i JOIN sys.tables t ON t.object_id = i.object_id WHERE i.name IS NOT NULL
            UNION ALL
            SELECT 'foreign key ' + fk.name FROM sys.foreign_keys fk
            UNION ALL
            SELECT 'migration ' + MigrationId + ' ' + ProductVersion FROM __EFMigrationsHistory
            """;
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();
        await using var command = new SqlCommand(sql, connection);
        await using var reader = await command.ExecuteReaderAsync();
        var lines = new List<string>();
        while (await reader.ReadAsync())
        {
            lines.Add(reader.GetString(0));
        }

        lines.Sort(StringComparer.Ordinal);
        return lines;
    }

    [GeneratedRegex(@"^\s*GO\s*$", RegexOptions.Multiline | RegexOptions.IgnoreCase)]
    private static partial Regex GoSeparator();
}
