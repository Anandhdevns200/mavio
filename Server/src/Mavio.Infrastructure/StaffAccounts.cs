using Mavio.Application;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Mavio.Infrastructure;

public sealed class StaffAccounts(UserManager<IdentityUser> users, MavioDbContext db) : IStaffAccounts
{
    public async Task<IReadOnlyList<UserView>> ListAsync(int page, CancellationToken ct)
    {
        var accounts = await users.Users.AsNoTracking().OrderBy(user => user.Email).ThenBy(user => user.Id)
            .Skip((page - 1) * 25).Take(25).ToListAsync(ct);
        var response = new List<UserView>(accounts.Count);
        foreach (var account in accounts)
        {
            ct.ThrowIfCancellationRequested();
            var roles = await users.GetRolesAsync(account);
            response.Add(new UserView(account.Id, account.Email!, account.LockoutEnd == DateTimeOffset.MaxValue, roles.ToArray()));
        }
        return response;
    }

    public async Task<StaffResult> CreateAsync(CreateStaffAccount input, CancellationToken ct)
    {
        if (!StaffRoles.IsManaged(input.Role)) return new(StaffOutcome.Protected);
        var user = new IdentityUser { Email = input.Email, UserName = input.Email, EmailConfirmed = true };
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var result = await users.CreateAsync(user, input.Password);
        if (!result.Succeeded) return Invalid(result);
        result = await users.AddToRoleAsync(user, input.Role);
        if (!result.Succeeded) return Invalid(result);
        await transaction.CommitAsync(ct);
        return new(StaffOutcome.Success, new UserView(user.Id, input.Email, false, [input.Role]));
    }

    public async Task<StaffResult> SetActivationAsync(string id, bool active, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        var user = await users.FindByIdAsync(id);
        if (user is null) return new(StaffOutcome.Missing);
        if (!CanManage(await users.GetRolesAsync(user))) return new(StaffOutcome.Protected);
        user.LockoutEnd = active ? null : DateTimeOffset.MaxValue;
        user.AccessFailedCount = 0;
        var result = await users.UpdateSecurityStampAsync(user);
        return result.Succeeded ? new(StaffOutcome.Success) : Invalid(result);
    }

    public async Task<StaffResult> SetRoleAsync(string id, string role, CancellationToken ct)
    {
        if (!StaffRoles.IsManaged(role)) return new(StaffOutcome.Protected);
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var user = await users.FindByIdAsync(id);
        if (user is null) return new(StaffOutcome.Missing);
        var roles = await users.GetRolesAsync(user);
        if (!CanManage(roles)) return new(StaffOutcome.Protected);
        if (roles.Count == 1 && roles.Contains(role)) return new(StaffOutcome.Success);

        var result = await users.RemoveFromRolesAsync(user, roles.Where(StaffRoles.IsManaged));
        if (!result.Succeeded) return Invalid(result);
        result = await users.AddToRoleAsync(user, role);
        if (!result.Succeeded) return Invalid(result);
        result = await users.UpdateSecurityStampAsync(user);
        if (!result.Succeeded) return Invalid(result);
        await transaction.CommitAsync(ct);
        return new(StaffOutcome.Success);
    }

    private static bool CanManage(IList<string> roles) =>
        !roles.Contains(StaffRoles.Administrator) && roles.Any(StaffRoles.IsManaged);

    private static StaffResult Invalid(IdentityResult result) =>
        new(StaffOutcome.Invalid, Errors: result.Errors.Select(error => error.Description).ToArray());
}
