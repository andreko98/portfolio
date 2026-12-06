using System.Net;
using System.Text.Json;
using SlaReport.Api.Data;

namespace SlaReport.Tests;

[Collection(ApiCollection.Name)]
public sealed class ReportApiTests(ApiFixture api)
{
    private static string ReportUrl(int companyId, string query) => $"/api/companies/{companyId}/sla-report?{query}";

    [Fact]
    public async Task Report_for_a_company_and_period_matches_the_counts_computed_from_the_raw_rows()
    {
        var response = await api.Client.GetAsync(ReportUrl(1, "from=2026-01-01&to=2026-03-31"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = body.RootElement;
        Assert.Equal(1, root.GetProperty("companyId").GetInt32());
        Assert.Equal("2026-01-01", root.GetProperty("from").GetString());
        Assert.Equal("2026-03-31", root.GetProperty("to").GetString());

        var expected = Dataset.Expected(1, new DateOnly(2026, 1, 1), new DateOnly(2026, 3, 31));
        var lines = root.GetProperty("byPriority").EnumerateArray().ToList();
        Assert.Equal(["P1", "P2", "P3", "P4"], lines.Select(l => l.GetProperty("priority").GetString()));
        foreach (var line in lines)
        {
            var (orders, completed, onTime) = expected[Enum.Parse<Priority>(line.GetProperty("priority").GetString()!)];
            Assert.True(orders > 0, "the seeded quarter has orders of every priority");
            AssertLine(line, orders, completed, onTime);
        }

        AssertLine(
            root.GetProperty("totals"),
            expected.Values.Sum(e => e.Orders),
            expected.Values.Sum(e => e.Completed),
            expected.Values.Sum(e => e.OnTime));
    }

    [Theory]
    [InlineData("to=2026-03-31", "from")]
    [InlineData("from=2026-01-01", "to")]
    [InlineData("from=2026-13-01&to=2026-03-31", "from")]
    [InlineData("from=01/01/2026&to=2026-03-31", "from")]
    [InlineData("from=2026-03-31&to=2026-01-01", "to")]
    [InlineData("from=2026-01-01&to=2027-01-02", "to")]
    [InlineData("from=2026-01-01&to=2026-03-31&aggregation=sometimes", "aggregation")]
    public async Task Invalid_input_returns_400_problem_details_without_touching_the_database(string query, string field)
    {
        api.Recorder.Clear();

        var response = await api.Client.GetAsync(ReportUrl(1, query));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(400, body.RootElement.GetProperty("status").GetInt32());
        Assert.True(body.RootElement.GetProperty("errors").TryGetProperty(field, out _), $"errors has '{field}'");
        Assert.Empty(api.Recorder.Commands);
    }

    [Theory]
    [InlineData("from=2025-01-01&to=2025-01-31")]
    [InlineData("from=0001-01-01&to=0001-01-01")]
    [InlineData("from=9999-12-31&to=9999-12-31")]
    [InlineData("from=9999-01-01&to=9999-12-31&aggregation=application")]
    public async Task Empty_period_returns_zero_counts_and_no_rates(string query)
    {
        var response = await api.Client.GetAsync(ReportUrl(1, query));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var lines = body.RootElement.GetProperty("byPriority").EnumerateArray().ToList();
        Assert.Equal(4, lines.Count);
        foreach (var line in lines.Append(body.RootElement.GetProperty("totals")))
        {
            AssertLine(line, 0, 0, 0);
        }
    }

    [Fact]
    public async Task Unknown_company_returns_404_problem_details()
    {
        var response = await api.Client.GetAsync(ReportUrl(99, "from=2026-01-01&to=2026-03-31"));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("Company not found", body.RootElement.GetProperty("title").GetString());
    }

    public static TheoryData<int, string> Periods => new()
    {
        { 1, "from=2026-01-01&to=2026-03-31" },
        { 1, "from=2026-01-01&to=2026-12-31" },
        { 2, "from=2026-07-15&to=2026-07-15" },
        { 3, "from=2026-06-01&to=2026-08-31" },
        { 3, "from=2025-01-01&to=2025-01-31" },
    };

    [Theory]
    [MemberData(nameof(Periods))]
    public async Task Aggregating_in_the_database_or_in_the_application_returns_the_same_body(int companyId, string query)
    {
        var inDatabase = await api.Client.GetStringAsync(ReportUrl(companyId, query + "&aggregation=database"));
        var inApplication = await api.Client.GetStringAsync(ReportUrl(companyId, query + "&aggregation=application"));
        var byDefault = await api.Client.GetStringAsync(ReportUrl(companyId, query));

        Assert.Equal(inDatabase, inApplication);
        Assert.Equal(inDatabase, byDefault);
    }

    [Fact]
    public async Task Only_the_rows_read_into_the_app_differ_between_the_two_versions()
    {
        const string query = "from=2026-01-01&to=2026-12-31";
        var expectedOrders = Dataset.Expected(1, new DateOnly(2026, 1, 1), new DateOnly(2026, 12, 31)).Values.Sum(e => e.Orders);

        api.Recorder.Clear();
        await api.Client.GetStringAsync(ReportUrl(1, query + "&aggregation=database"));
        var inDatabase = api.Recorder.Commands;
        api.Recorder.Clear();
        await api.Client.GetStringAsync(ReportUrl(1, query + "&aggregation=application"));
        var inApplication = api.Recorder.Commands;

        // Same number of queries: the company check and the report query.
        Assert.Equal(2, inDatabase.Count);
        Assert.Equal(2, inApplication.Count);
        Assert.Equal(inDatabase[0].Sql, inApplication[0].Sql);
        Assert.Equal(1, inDatabase[0].RowsRead);
        // The report query: one row per priority versus one row per order.
        Assert.Equal(4, inDatabase[1].RowsRead);
        Assert.Equal(expectedOrders, inApplication[1].RowsRead);
        Assert.Contains("GROUP BY", inDatabase[1].Sql);
        Assert.DoesNotContain("GROUP BY", inApplication[1].Sql);
    }

    private static void AssertLine(JsonElement line, int orders, int completed, int onTime)
    {
        Assert.Equal(orders, line.GetProperty("orders").GetInt32());
        Assert.Equal(completed, line.GetProperty("completed").GetInt32());
        Assert.Equal(onTime, line.GetProperty("onTime").GetInt32());
        Assert.Equal(completed - onTime, line.GetProperty("late").GetInt32());
        Assert.Equal(orders - completed, line.GetProperty("open").GetInt32());
        var rate = line.GetProperty("onTimeRate");
        if (completed == 0)
        {
            Assert.Equal(JsonValueKind.Null, rate.ValueKind);
        }
        else
        {
            Assert.Equal(Math.Round((decimal)onTime / completed, 4), rate.GetDecimal());
        }
    }
}
