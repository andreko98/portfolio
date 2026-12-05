using Microsoft.EntityFrameworkCore;

namespace SlaReport.Api.Data;

public sealed class SlaDbContext(DbContextOptions<SlaDbContext> options) : DbContext(options)
{
    /// <summary>
    /// SQL Server 2019 (150). Pinned so EF Core generates the same SQL on SQL Server 2019 (LocalDB) and 2025 (CI).
    /// </summary>
    public const int CompatibilityLevel = 150;

    public DbSet<Company> Companies => Set<Company>();

    public DbSet<WorkOrder> WorkOrders => Set<WorkOrder>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Company>(company =>
        {
            company.Property(c => c.Id).ValueGeneratedNever();
            company.Property(c => c.Name).HasMaxLength(100);
        });

        modelBuilder.Entity<WorkOrder>(order =>
        {
            order.Property(o => o.Priority).HasConversion<byte>();
            order.Property(o => o.CreatedAt).HasColumnType("datetime2(0)");
            order.Property(o => o.DueAt).HasColumnType("datetime2(0)");
            order.Property(o => o.CompletedAt).HasColumnType("datetime2(0)");
            order.HasOne<Company>().WithMany().HasForeignKey(o => o.CompanyId).OnDelete(DeleteBehavior.Restrict);
            // Serves both report versions: the filter is (company, period), the columns the report reads are included.
            order.HasIndex(o => new { o.CompanyId, o.CreatedAt })
                .IncludeProperties(o => new { o.Priority, o.DueAt, o.CompletedAt });
        });
    }
}
