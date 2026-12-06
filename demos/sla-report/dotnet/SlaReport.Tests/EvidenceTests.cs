using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using SlaReport.Api.Data;

namespace SlaReport.Tests;

/// <summary>
/// Records the evidence shown on the demo page. Everything outside "informational" is deterministic: the same
/// sources give the same bytes on any SQL Server, so CI can regenerate it and fail on a difference.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class EvidenceTests(ApiFixture api)
{
    /// <summary>Where to write the evidence JSON (set by npm run verify:api).</summary>
    public const string OutputVariable = "SLA_EVIDENCE_OUT";

    /// <summary>Optional free-text label for the machine that produced the timings.</summary>
    public const string MachineLabelVariable = "SLA_MACHINE_LABEL";

    private const string ReportUrl = "/api/companies/1/sla-report?from=2026-01-01&to=2026-03-31";
    private const string InvalidUrl = "/api/companies/1/sla-report?from=2026-03-31&to=2026-01-01";
    private const string ComparisonUrl = "/api/companies/1/sla-report?from=2026-01-01&to=2026-12-31";
    private const int WarmupRunsPerVersion = 3;
    private const int SamplesPerVersion = 20;
    private const string Masked = "(varies per request)";

    private static readonly string[] Versions = ["database", "application"];

    [Fact]
    public async Task Evidence_run_records_the_exchange_the_sql_and_both_report_versions()
    {
        var report = await ExchangeAsync("report", ReportUrl);
        var invalid = await ExchangeAsync("validation-error", InvalidUrl);
        Assert.Equal(200, report["response"]!["status"]!.GetValue<int>());
        Assert.Equal(400, invalid["response"]!["status"]!.GetValue<int>());

        var versions = new JsonArray();
        var bodies = new List<string>();
        foreach (var version in Versions)
        {
            var (measured, body) = await MeasureAsync(version);
            versions.Add(measured);
            bodies.Add(body);
        }

        Assert.Equal(bodies[0], bodies[1]);

        var evidence = new JsonObject
        {
            ["schema"] = 1,
            ["stack"] = new JsonObject
            {
                ["efCore"] = Version(typeof(DbContext)),
                ["sqlClient"] = Version(typeof(SqlConnection)),
                ["compatibilityLevel"] = SlaDbContext.CompatibilityLevel,
            },
            ["dataset"] = new JsonObject
            {
                ["description"] = "Fictional work orders generated from a fixed seed",
                ["seed"] = Dataset.Seed,
                ["companies"] = Dataset.Companies.Count,
                ["ordersPerCompany"] = Dataset.OrdersPerCompany,
                ["workOrders"] = Dataset.WorkOrders.Count,
                ["openedBetween"] = "2026-01-01/2026-12-31",
            },
            ["examples"] = new JsonArray(report, invalid),
            ["comparison"] = new JsonObject
            {
                ["request"] = new JsonObject { ["method"] = "GET", ["url"] = ComparisonUrl + "&aggregation={database|application}" },
                ["isolatedChange"] = "where the per-priority counts are computed; the filter, the WorkOrders columns read and AsNoTracking are the same",
                ["versions"] = versions,
                ["sameResponseBody"] = bodies[0] == bodies[1],
            },
            ["informational"] = new JsonObject
            {
                ["note"] = "Not compared by CI: timings and the server and runtime versions depend on the machine and the server.",
                ["generatedAt"] = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                ["environment"] = await EnvironmentAsync(),
                ["timing"] = await TimeAsync(),
            },
        };

        var output = Environment.GetEnvironmentVariable(OutputVariable);
        if (!string.IsNullOrEmpty(output))
        {
            var options = new JsonSerializerOptions { WriteIndented = true, Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
            await File.WriteAllTextAsync(output, evidence.ToJsonString(options) + "\n");
        }
    }

    private async Task<JsonObject> ExchangeAsync(string name, string url)
    {
        api.Recorder.Clear();
        var response = await api.Client.GetAsync(url);
        var queries = api.Recorder.Commands.Count;
        var body = JsonNode.Parse(await response.Content.ReadAsStringAsync())!.AsObject();
        if (body.ContainsKey("traceId"))
        {
            body["traceId"] = Masked;
        }

        return new JsonObject
        {
            ["name"] = name,
            ["request"] = new JsonObject { ["method"] = "GET", ["url"] = url },
            ["response"] = new JsonObject
            {
                ["status"] = (int)response.StatusCode,
                ["contentType"] = response.Content.Headers.ContentType?.ToString(),
                ["body"] = body,
            },
            ["sqlQueries"] = queries,
        };
    }

    private async Task<(JsonObject Measured, string Body)> MeasureAsync(string version)
    {
        api.Recorder.Clear();
        var body = await api.Client.GetStringAsync($"{ComparisonUrl}&aggregation={version}");
        var commands = api.Recorder.Commands;
        var measured = new JsonObject
        {
            ["aggregation"] = version,
            ["queries"] = commands.Count,
            ["rowsReadIntoApp"] = commands.Sum(c => c.RowsRead ?? 0),
            ["responseSha256"] = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(body))),
            ["commands"] = new JsonArray(commands.Select(c => (JsonNode)new JsonObject
            {
                ["sql"] = c.Sql.ReplaceLineEndings("\n"),
                ["parameters"] = new JsonArray(c.Parameters.Select(p => (JsonNode)new JsonObject
                {
                    ["name"] = p.Name,
                    ["value"] = p.Value,
                }).ToArray()),
                ["rowsRead"] = c.RowsRead,
            }).ToArray()),
        };
        return (measured, body);
    }

    /// <summary>Warm-up, then a fixed number of samples per version in alternating order (ABBA...), recorder off.</summary>
    private async Task<JsonObject> TimeAsync()
    {
        var samples = Versions.ToDictionary(v => v, _ => new List<double>());
        api.Recorder.Enabled = false;
        try
        {
            for (var i = 0; i < WarmupRunsPerVersion; i++)
            {
                foreach (var version in Versions)
                {
                    await TimeOneAsync(version);
                }
            }

            for (var i = 0; i < SamplesPerVersion; i++)
            {
                var order = i % 2 == 0 ? Versions : Versions.Reverse().ToArray();
                foreach (var version in order)
                {
                    samples[version].Add(await TimeOneAsync(version));
                }
            }
        }
        finally
        {
            api.Recorder.Enabled = true;
        }

        var result = new JsonObject
        {
            ["method"] = "In-process HTTP request (TestServer) through EF Core to SQL Server, response body read; " +
                $"{WarmupRunsPerVersion} warm-up runs per version, then {SamplesPerVersion} samples per version in alternating order.",
            ["unit"] = "ms",
            ["request"] = ComparisonUrl,
            ["warmupRunsPerVersion"] = WarmupRunsPerVersion,
            ["samplesPerVersion"] = SamplesPerVersion,
        };
        foreach (var (version, values) in samples)
        {
            var sorted = values.Order().ToList();
            var median = (sorted[(sorted.Count - 1) / 2] + sorted[sorted.Count / 2]) / 2;
            result[version] = new JsonObject
            {
                ["median"] = Math.Round(median, 2),
                ["min"] = Math.Round(sorted[0], 2),
                ["max"] = Math.Round(sorted[^1], 2),
                ["samples"] = new JsonArray(values.Select(v => (JsonNode)Math.Round(v, 2)).ToArray()),
            };
        }

        return result;
    }

    private async Task<double> TimeOneAsync(string version)
    {
        var clock = Stopwatch.StartNew();
        await api.Client.GetStringAsync($"{ComparisonUrl}&aggregation={version}");
        return clock.Elapsed.TotalMilliseconds;
    }

    private async Task<JsonObject> EnvironmentAsync()
    {
        await using var connection = new SqlConnection(api.ConnectionString);
        await connection.OpenAsync();
        await using var command = new SqlCommand(
            "SELECT CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(128)), CAST(SERVERPROPERTY('Edition') AS nvarchar(128))",
            connection);
        await using var reader = await command.ExecuteReaderAsync();
        await reader.ReadAsync();
        return new JsonObject
        {
            ["machineLabel"] = Environment.GetEnvironmentVariable(MachineLabelVariable) ?? "unlabelled",
            ["sqlServerVersion"] = reader.GetString(0),
            ["sqlServerEdition"] = reader.GetString(1),
            ["os"] = RuntimeInformation.OSDescription,
            ["dotnet"] = RuntimeInformation.FrameworkDescription,
            ["logicalCpus"] = Environment.ProcessorCount,
        };
    }

    private static string Version(Type type) =>
        type.Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion.Split('+')[0] ?? "unknown";
}
