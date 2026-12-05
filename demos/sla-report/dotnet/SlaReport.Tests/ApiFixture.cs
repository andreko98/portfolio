using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SlaReport.Api.Data;

namespace SlaReport.Tests;

/// <summary>The real API in memory (TestServer), on a migrated and seeded SQL Server database.</summary>
public sealed class ApiFixture : IAsyncLifetime
{
    private TestDatabase? _database;
    private WebApplicationFactory<Program>? _factory;

    public SqlRecorder Recorder { get; } = new();

    public HttpClient Client { get; private set; } = null!;

    public string ConnectionString => _database!.ConnectionString;

    public async Task InitializeAsync()
    {
        _database = await TestDatabase.CreateAsync("api");
        await using (var context = CreateContext(_database.ConnectionString))
        {
            await context.Database.MigrateAsync();
        }

        await Dataset.SeedAsync(_database.ConnectionString);
        _factory = new SlaApiFactory(_database.ConnectionString, Recorder);
        Client = _factory.CreateClient();
    }

    public async Task DisposeAsync()
    {
        Client?.Dispose();
        if (_factory is not null)
        {
            await _factory.DisposeAsync();
        }

        if (_database is not null)
        {
            await _database.DisposeAsync();
        }
    }

    public static SlaDbContext CreateContext(string connectionString) =>
        new(new DbContextOptionsBuilder<SlaDbContext>()
            .UseSqlServer(connectionString, sql => sql.UseCompatibilityLevel(SlaDbContext.CompatibilityLevel))
            .Options);

    private sealed class SlaApiFactory(string connectionString, SqlRecorder recorder) : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Production");
            builder.UseSetting("ConnectionStrings:Sla", connectionString);
            builder.ConfigureTestServices(services =>
                services.ConfigureDbContext<SlaDbContext>(options => options.AddInterceptors(recorder)));
        }
    }
}

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFixture>
{
    public const string Name = "api";
}
