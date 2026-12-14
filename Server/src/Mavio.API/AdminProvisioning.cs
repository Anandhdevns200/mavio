using Mavio.Application;
using Microsoft.AspNetCore.Identity;

internal static class AdminProvisioning
{

    public static async Task RunAsync(IServiceProvider services, IConfiguration configuration)
    {
        var email = configuration["Admin:Email"] ?? throw new InvalidOperationException("Set Admin:Email.");
        var users = services.GetRequiredService<UserManager<IdentityUser>>();
        var roles = services.GetRequiredService<RoleManager<IdentityRole>>();
        if (!await roles.RoleExistsAsync(StaffRoles.Administrator))
            RequireSuccess(await roles.CreateAsync(new IdentityRole(StaffRoles.Administrator)));
        if (!await roles.RoleExistsAsync(StaffRoles.EnquiryOperator))
            RequireSuccess(await roles.CreateAsync(new IdentityRole(StaffRoles.EnquiryOperator)));
        if (!await roles.RoleExistsAsync(StaffRoles.EnquiryViewer))
            RequireSuccess(await roles.CreateAsync(new IdentityRole(StaffRoles.EnquiryViewer)));
        var user = await users.FindByEmailAsync(email);
        if (user is null)
        {
            var password = configuration["Admin:Password"] ??
                throw new InvalidOperationException("Set Admin:Password through a secret provider.");
            user = new IdentityUser { UserName = email, Email = email, EmailConfirmed = true };
            RequireSuccess(await users.CreateAsync(user, password));
        }
        if (!await users.IsInRoleAsync(user, StaffRoles.Administrator))
            RequireSuccess(await users.AddToRoleAsync(user, StaffRoles.Administrator));
    }

    private static void RequireSuccess(IdentityResult result)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException(string.Join(", ", result.Errors.Select(error => error.Code)));
    }
}
