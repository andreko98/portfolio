namespace WorkOrders.Domain;

public static class DomainErrorCode
{
    public const string TenantNotFound = "TENANT_NOT_FOUND";
    public const string InvalidTitle = "INVALID_TITLE";
    public const string InvalidLocation = "INVALID_LOCATION";
    public const string InvalidCost = "INVALID_COST";
    public const string InvalidPriority = "INVALID_PRIORITY";
    public const string InvalidTransition = "INVALID_TRANSITION";
    public const string TerminalStatus = "TERMINAL_STATUS";
    public const string ApproverRequired = "APPROVER_REQUIRED";
    public const string TechnicianRequired = "TECHNICIAN_REQUIRED";
    public const string NoteRequired = "NOTE_REQUIRED";
    public const string ReasonRequired = "REASON_REQUIRED";
    public const string TextTooLong = "TEXT_TOO_LONG";
    public const string InconsistentOrder = "INCONSISTENT_ORDER";
    public const string InvalidJson = "INVALID_JSON";
    public const string InternalError = "INTERNAL_ERROR";

    public static readonly IReadOnlyList<string> All =
    [
        TenantNotFound, InvalidTitle, InvalidLocation, InvalidCost, InvalidPriority, InvalidTransition,
        TerminalStatus, ApproverRequired, TechnicianRequired, NoteRequired, ReasonRequired, TextTooLong, InconsistentOrder, InvalidJson, InternalError,
    ];
}

public sealed record DomainError(string Code, string MessageKey, IReadOnlyDictionary<string, string>? Params = null);

public abstract record Result<T>
{
    public static Result<T> Ok(T value) => new OkResult<T>(value);
    public static Result<T> Err(string code, string messageKey, IReadOnlyDictionary<string, string>? @params = null) =>
        new ErrResult<T>(new DomainError(code, messageKey, @params));
}

public sealed record OkResult<T>(T Value) : Result<T>;

public sealed record ErrResult<T>(DomainError Error) : Result<T>;
