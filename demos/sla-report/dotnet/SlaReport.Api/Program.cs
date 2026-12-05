using Microsoft.EntityFrameworkCore;
using SlaReport.Api.Data;
using SlaReport.Api.Reports;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.AddDbContext<SlaDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("Sla"),
        sql => sql.UseCompatibilityLevel(SlaDbContext.CompatibilityLevel)));

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.MapSlaReport();

app.Run();

public partial class Program;
