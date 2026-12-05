using System.Text.Json;
using System.Text.Json.Serialization;
using WorkOrders.Domain;

namespace WorkOrders.Wasm;

[JsonSourceGenerationOptions(
    JsonSerializerDefaults.Web,
    UseStringEnumConverter = true,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    PropertyNameCaseInsensitive = true)]
[JsonSerializable(typeof(IReadOnlyList<TenantConfig>))]
[JsonSerializable(typeof(TenantConfig))]
[JsonSerializable(typeof(WorkOrder))]
[JsonSerializable(typeof(IReadOnlyList<WorkOrder>))]
[JsonSerializable(typeof(List<WorkOrder>))]
[JsonSerializable(typeof(CreateOrderRequest))]
[JsonSerializable(typeof(TransitionRequestDto))]
[JsonSerializable(typeof(ResultDto<WorkOrder>))]
[JsonSerializable(typeof(EvaluationResult))]
[JsonSerializable(typeof(OrderSummary))]
[JsonSerializable(typeof(AuditEntry))]
[JsonSerializable(typeof(DomainError))]
[JsonSerializable(typeof(string))]
public partial class WorkOrdersJsonContext : JsonSerializerContext
{
}
