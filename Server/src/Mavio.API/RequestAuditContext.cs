using System.Security.Claims;
using Mavio.Infrastructure;

internal sealed class RequestAuditContext(IHttpContextAccessor accessor) : IAuditContext
{
    public string Actor => accessor.HttpContext is { } context
        ? context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "anonymous"
        : "system";

    public string CorrelationId => accessor.HttpContext?.TraceIdentifier ?? "";
}
