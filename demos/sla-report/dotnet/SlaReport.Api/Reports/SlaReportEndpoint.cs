using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SlaReport.Api.Data;

namespace SlaReport.Api.Reports;

public static class SlaReportEndpoint
{
    public const int MaxPeriodDays = 366;

    public static void MapSlaReport(this IEndpointRouteBuilder app) =>
        app.MapGet("/api/companies/{companyId:int}/sla-report", HandleAsync);

    private static async Task<IResult> HandleAsync(
        int companyId,
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromQuery] string? aggregation,
        SlaDbContext db,
        CancellationToken cancellationToken)
    {
        // Validate before any database access: invalid input never reaches SQL Server.
        var errors = new Dictionary<string, string[]>();
        var fromDate = ParseDate(from, "from", errors);
        var toDate = ParseDate(to, "to", errors);
        if (fromDate is { } start && toDate is { } end)
        {
            if (end < start)
            {
                errors["to"] = ["Must be on or after 'from'."];
            }
            else if (end.DayNumber - start.DayNumber + 1 > MaxPeriodDays)
            {
                errors["to"] = [$"The period can span at most {MaxPeriodDays} days."];
            }
        }

        var mode = aggregation?.ToLowerInvariant() switch
        {
            null or "database" => Aggregation.Database,
            "application" => Aggregation.Application,
            _ => (Aggregation?)null,
        };
        if (mode is null)
        {
            errors["aggregation"] = ["Use 'database' or 'application'."];
        }

        if (errors.Count > 0)
        {
            return TypedResults.ValidationProblem(errors);
        }

        if (!await db.Companies.AnyAsync(c => c.Id == companyId, cancellationToken))
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Company not found",
                detail: $"There is no company with id {companyId}.");
        }

        var counts = await SlaReportQueries.CountAsync(db, companyId, fromDate!.Value, toDate!.Value, mode!.Value, cancellationToken);
        return TypedResults.Ok(SlaReportQueries.Build(companyId, fromDate.Value, toDate.Value, counts));
    }

    private static DateOnly? ParseDate(string? value, string field, Dictionary<string, string[]> errors)
    {
        if (string.IsNullOrEmpty(value))
        {
            errors[field] = ["Required. Use the format yyyy-MM-dd."];
            return null;
        }

        if (!DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
        {
            errors[field] = ["Use the format yyyy-MM-dd."];
            return null;
        }

        return date;
    }
}
