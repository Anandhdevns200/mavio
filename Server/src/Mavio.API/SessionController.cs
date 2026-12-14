using Mavio.Application;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

[ApiController]
[AutoValidateAntiforgeryToken]
[Route("api/v1/admin/session")]
public sealed class SessionController(SignInManager<IdentityUser> signIn, IAntiforgery antiforgery) : ControllerBase
{
    [HttpGet("csrf")]
    [ResponseCache(NoStore = true)]
    public IActionResult Csrf() => Ok(new { token = antiforgery.GetAndStoreTokens(HttpContext).RequestToken });

    [HttpPost]
    [EnableRateLimiting("public-write")]
    public async Task<IActionResult> Login(AdminCredentials credentials)
    {
        var user = await signIn.UserManager.FindByEmailAsync(credentials.Email);
        if (user is null || (!await signIn.UserManager.IsInRoleAsync(user, StaffRoles.Administrator) &&
            !await signIn.UserManager.IsInRoleAsync(user, StaffRoles.EnquiryOperator) &&
            !await signIn.UserManager.IsInRoleAsync(user, StaffRoles.EnquiryViewer)))
            return Unauthorized();
        var result = await signIn.PasswordSignInAsync(user, credentials.Password, false, lockoutOnFailure: true);
        return result.Succeeded ? NoContent() : Unauthorized();
    }

    [HttpGet]
    [Authorize(Roles = StaffRoles.EnquiryAccess)]
    [ResponseCache(NoStore = true)]
    public IActionResult Current() => Ok(new
    {
        administrator = User.IsInRole(StaffRoles.Administrator),
        enquiryWrite = User.IsInRole(StaffRoles.Administrator) || User.IsInRole(StaffRoles.EnquiryOperator)
    });

    [HttpDelete]
    [Authorize(Roles = StaffRoles.EnquiryAccess)]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }
}

public sealed record AdminCredentials(
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(256)] string Password);
