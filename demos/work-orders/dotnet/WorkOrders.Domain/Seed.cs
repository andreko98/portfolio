namespace WorkOrders.Domain;

/// <summary>
/// Example orders for both fictional tenants. They are built through <see cref="Fsm"/>, so every
/// status and audit trail is one the rules themselves would produce.
/// </summary>
public static class Seed
{
    private sealed record Example(
        string TitlePt,
        string TitleEn,
        string LocationPt,
        string LocationEn,
        Priority Priority,
        long CostCents,
        double CreatedHoursAgo,
        Status Target);

    private static readonly IReadOnlyDictionary<string, Example[]> Examples = new Dictionary<string, Example[]>
    {
        [Tenants.Voltaris] =
        [
            new("Troca de transformador na subestação", "Replace substation transformer", "Subestação Norte", "North substation", Priority.P1, 480_000, 1, Status.PendingApproval),
            new("Inspeção termográfica em cabine primária", "Thermal inspection of primary cabin", "Cabine 12", "Cabin 12", Priority.P2, 320_000, 2, Status.Approved),
            new("Religação de rede após temporal", "Restore grid after storm", "Bairro Jardim Azul", "Jardim Azul district", Priority.P1, 90_000, 0.5, Status.InField),
            new("Substituição de medidor danificado", "Replace damaged meter", "Rua das Acácias", "Acácias street", Priority.P1, 35_000, 3.6, Status.InField),
            new("Poda preventiva junto à rede", "Preventive tree trimming near lines", "Rodovia Estadual km 8", "State highway km 8", Priority.P4, 60_000, 74, Status.InField),
            new("Manutenção de chave seccionadora", "Disconnect switch maintenance", "Subestação Sul", "South substation", Priority.P1, 150_000, 5, Status.Completed),
        ],
        [Tenants.Logvia] =
        [
            new("Revisão completa da câmara fria", "Full cold room overhaul", "CD Leste", "East DC", Priority.P1, 1_250_000, 1, Status.PendingApproval),
            new("Calibração de balança rodoviária", "Truck scale calibration", "Pátio de cargas", "Freight yard", Priority.P2, 1_100_000, 2, Status.Approved),
            new("Reparo de empilhadeira", "Forklift repair", "CD Oeste", "West DC", Priority.P1, 240_000, 0.5, Status.InField),
            new("Troca de doca niveladora", "Replace dock leveler", "Doca 4", "Dock 4", Priority.P1, 480_000, 5.4, Status.InField),
            new("Manutenção de esteira de triagem", "Sorting conveyor maintenance", "Hub Central", "Central hub", Priority.P4, 300_000, 98, Status.InField),
            new("Conserto de portão automático", "Fix automatic gate", "Portaria 2", "Gate 2", Priority.P1, 80_000, 7, Status.Completed),
        ],
    };

    public static IReadOnlyList<WorkOrder> CreateSeed(DateTimeOffset now, string lang = "pt")
    {
        var english = lang == "en";
        var orders = new List<WorkOrder>();
        foreach (var tenant in Tenants.All)
        {
            var created = new List<WorkOrder>();
            foreach (var example in Examples[tenant.Id])
            {
                var order = Build(tenant, example, now, english, created);
                created.Add(order);
            }
            orders.AddRange(created);
        }
        return orders;
    }

    private static WorkOrder Build(TenantConfig tenant, Example example, DateTimeOffset now, bool english, IReadOnlyCollection<WorkOrder> existing)
    {
        var start = now.AddHours(-example.CreatedHoursAgo);
        var request = new CreateOrderRequest(
            tenant.Id,
            english ? example.TitleEn : example.TitlePt,
            english ? example.LocationEn : example.LocationPt,
            example.Priority.ToString(),
            example.CostCents,
            english ? "Service desk" : "Central de atendimento");
        var order = Unwrap(Fsm.CreateOrder(request, start, existing: existing, id: $"seed-{tenant.Id}-{existing.Count + 1}"));

        if (example.Target == Status.PendingApproval) return order;
        var step = start;
        if (order.Status == Status.PendingApproval)
        {
            step = step.AddMinutes(10);
            var approver = english ? "Maintenance coordination" : "Coordenação de manutenção";
            order = Unwrap(Fsm.TransitionOrder(order, new TransitionRequest(TransitionAction.Approve, approver, Approver: approver), step));
        }
        if (example.Target == Status.Approved) return order;

        step = step.AddMinutes(10);
        var team = english ? "Team Alpha" : "Equipe Alfa";
        order = Unwrap(Fsm.TransitionOrder(order, new TransitionRequest(TransitionAction.Dispatch, english ? "Dispatch desk" : "Central de despacho", TechnicianName: team), step));
        if (example.Target == Status.InField) return order;

        var done = start.AddHours(Tenants.SlaHours(tenant, example.Priority) / 2);
        var note = english ? "Service done and tested on site." : "Serviço concluído e testado no local.";
        return Unwrap(Fsm.TransitionOrder(order, new TransitionRequest(TransitionAction.Complete, team, Note: note), done));
    }

    private static WorkOrder Unwrap(Result<WorkOrder> result) => result switch
    {
        OkResult<WorkOrder> ok => ok.Value,
        ErrResult<WorkOrder> err => throw new InvalidOperationException($"Invalid seed data: {err.Error.Code}"),
        _ => throw new InvalidOperationException("Invalid seed data"),
    };
}
