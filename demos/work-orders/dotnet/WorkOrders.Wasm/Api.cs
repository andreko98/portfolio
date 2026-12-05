using System.Runtime.InteropServices.JavaScript;
using System.Text.Json;
using WorkOrders.Domain;

namespace WorkOrders.Wasm;

public sealed record TransitionRequestDto(
    string Action,
    string Actor,
    string? Approver,
    string? TechnicianName,
    string? Note,
    string? Reason);

public sealed record ResultDto<T>(bool Ok, T? Value, DomainError? Error);

[System.Runtime.Versioning.SupportedOSPlatform("browser")]
public static partial class Api
{

    [JSExport]
    public static string GetTenants()
    {
        try
        {
            return JsonSerializer.Serialize(Tenants.All, WorkOrdersJsonContext.Default.IReadOnlyListTenantConfig);
        }
        catch (Exception)
        {
            return SafeInternal();
        }
    }

    [JSExport]
    public static string CreateSeed(string nowIso, string lang)
    {
        try
        {
            var now = ParseTime(nowIso);
            return JsonSerializer.Serialize(Seed.CreateSeed(now, lang), WorkOrdersJsonContext.Default.IReadOnlyListWorkOrder);
        }
        catch (Exception)
        {
            return SafeInternal();
        }
    }

    [JSExport]
    public static string CreateOrder(string requestJson, string existingOrdersJson, string nowIso)
    {
        try
        {
            var request = JsonSerializer.Deserialize<CreateOrderRequest>(requestJson, WorkOrdersJsonContext.Default.CreateOrderRequest);
            var existing = JsonSerializer.Deserialize<List<WorkOrder>>(existingOrdersJson, WorkOrdersJsonContext.Default.ListWorkOrder) ?? [];
            if (request is null) return Err(DomainErrorCode.InvalidJson, "error.INVALID_JSON");
            var result = Fsm.CreateOrder(request, ParseTime(nowIso), existing: existing);
            return SerializeResult(result);
        }
        catch (JsonException)
        {
            return Err(DomainErrorCode.InvalidJson, "error.INVALID_JSON");
        }
        catch (Exception)
        {
            return SafeInternal();
        }
    }

    [JSExport]
    public static string TransitionOrder(string orderJson, string requestJson, string nowIso)
    {
        try
        {
            var order = JsonSerializer.Deserialize<WorkOrder>(orderJson, WorkOrdersJsonContext.Default.WorkOrder);
            var dto = JsonSerializer.Deserialize<TransitionRequestDto>(requestJson, WorkOrdersJsonContext.Default.TransitionRequestDto);
            if (order is null || dto is null) return Err(DomainErrorCode.InvalidJson, "error.INVALID_JSON");
            var action = ParseAction(dto.Action);
            if (action is null) return Err(DomainErrorCode.InvalidTransition, "error.INVALID_TRANSITION");
            var request = new TransitionRequest(action.Value, dto.Actor, dto.Approver, dto.TechnicianName, dto.Note, dto.Reason);
            var result = Fsm.TransitionOrder(order, request, ParseTime(nowIso));
            return SerializeResult(result);
        }
        catch (JsonException)
        {
            return Err(DomainErrorCode.InvalidJson, "error.INVALID_JSON");
        }
        catch (Exception)
        {
            return SafeInternal();
        }
    }

    [JSExport]
    public static string EvaluateOrders(string ordersJson, string nowIso)
    {
        try
        {
            var orders = JsonSerializer.Deserialize<List<WorkOrder>>(ordersJson, WorkOrdersJsonContext.Default.ListWorkOrder) ?? [];
            var evaluation = Sla.EvaluateOrders(orders, ParseTime(nowIso));
            return JsonSerializer.Serialize(evaluation, WorkOrdersJsonContext.Default.EvaluationResult);
        }
        catch (Exception)
        {
            return SafeInternal();
        }
    }

    private static TransitionAction? ParseAction(string action) => action switch
    {
        "approve" or "Approve" => TransitionAction.Approve,
        "cancel" or "Cancel" => TransitionAction.Cancel,
        "dispatch" or "Dispatch" => TransitionAction.Dispatch,
        "complete" or "Complete" => TransitionAction.Complete,
        _ => null,
    };

    private static DateTimeOffset ParseTime(string iso) =>
        DateTimeOffset.TryParse(iso, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.AssumeUniversal, out var value)
            ? value
            : DateTimeOffset.UtcNow;

    private static string SerializeResult(Result<WorkOrder> result) => result switch
    {
        OkResult<WorkOrder> ok => JsonSerializer.Serialize(new ResultDto<WorkOrder>(true, ok.Value, null), WorkOrdersJsonContext.Default.ResultDtoWorkOrder),
        ErrResult<WorkOrder> e => JsonSerializer.Serialize(new ResultDto<WorkOrder>(false, null, e.Error), WorkOrdersJsonContext.Default.ResultDtoWorkOrder),
        _ => SafeInternal(),
    };

    private static string Err(string code, string messageKey) =>
        JsonSerializer.Serialize(new ResultDto<WorkOrder>(false, null, new DomainError(code, messageKey)), WorkOrdersJsonContext.Default.ResultDtoWorkOrder);

    private static string SafeInternal() =>
        JsonSerializer.Serialize(new ResultDto<WorkOrder>(false, null, new DomainError(DomainErrorCode.InternalError, "error.INTERNAL_ERROR")), WorkOrdersJsonContext.Default.ResultDtoWorkOrder);
}
