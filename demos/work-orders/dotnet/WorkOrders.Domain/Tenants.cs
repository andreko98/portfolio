namespace WorkOrders.Domain;

public static class Tenants
{
    public const string Voltaris = "voltaris";
    public const string Logvia = "logvia";

    private static readonly Dictionary<Priority, double> VoltarisSla = new()
    {
        [Priority.P1] = 4, [Priority.P2] = 8, [Priority.P3] = 24, [Priority.P4] = 72,
    };

    private static readonly Dictionary<Priority, double> LogviaSla = new()
    {
        [Priority.P1] = 6, [Priority.P2] = 12, [Priority.P3] = 48, [Priority.P4] = 96,
    };

    public static readonly IReadOnlyList<TenantConfig> All =
    [
        new TenantConfig(Voltaris, "Voltaris Energia", "#38bdf8", "rgba(56, 189, 248, 0.15)", "#1e4a6e", 250_000, VoltarisSla),
        new TenantConfig(Logvia, "Logvia Express", "#fbbf24", "rgba(251, 191, 36, 0.15)", "#5a4a1a", 1_000_000, LogviaSla),
    ];

    public static TenantConfig? Find(string id) => All.FirstOrDefault(t => t.Id == id);

    public static bool IsTenant(string id) => id is Voltaris or Logvia;

    public static double SlaHours(TenantConfig tenant, Priority priority) => tenant.SlaHours[priority];
}
