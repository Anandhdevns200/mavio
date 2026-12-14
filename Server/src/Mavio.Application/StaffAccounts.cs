using System.ComponentModel.DataAnnotations;

namespace Mavio.Application;

public static class StaffRoles
{
    public const string Administrator = "Administrator";
    public const string EnquiryOperator = "EnquiryOperator";
    public const string EnquiryViewer = "EnquiryViewer";
    public const string EnquiryWrite = Administrator + "," + EnquiryOperator;
    public const string EnquiryAccess = EnquiryWrite + "," + EnquiryViewer;
    public static bool IsManaged(string role) => role is EnquiryOperator or EnquiryViewer;
}

public sealed record UserView(string Id, string Email, bool Inactive, string[] Roles);
public sealed record CreateStaffAccount([Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(256, MinimumLength = 12)] string Password,
    [Required, AllowedValues(StaffRoles.EnquiryViewer, StaffRoles.EnquiryOperator)] string Role);
public sealed record SetActivation([Required] bool? Active);
public sealed record SetUserRole([Required, AllowedValues(StaffRoles.EnquiryViewer, StaffRoles.EnquiryOperator)] string Role);

public enum StaffOutcome { Success, Missing, Protected, Invalid }

public sealed record StaffResult(StaffOutcome Outcome, UserView? User = null, string[]? Errors = null);

public interface IStaffAccounts
{
    Task<IReadOnlyList<UserView>> ListAsync(int page, CancellationToken ct);
    Task<StaffResult> CreateAsync(CreateStaffAccount input, CancellationToken ct);
    Task<StaffResult> SetActivationAsync(string id, bool active, CancellationToken ct);
    Task<StaffResult> SetRoleAsync(string id, string role, CancellationToken ct);
}
