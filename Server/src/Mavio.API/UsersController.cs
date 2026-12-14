using System.ComponentModel.DataAnnotations;
using Mavio.Application;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Authorize(Roles = StaffRoles.Administrator)]
[AutoValidateAntiforgeryToken]
[Route("api/v1/admin/users")]
public sealed class UsersController(IStaffAccounts accounts) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<UserView>> List(CancellationToken ct, [Range(1, 100000)] int page = 1) =>
        accounts.ListAsync(page, ct);

    [HttpPost]
    public async Task<IActionResult> Create(CreateStaffAccount input, CancellationToken ct) =>
        ToResponse(await accounts.CreateAsync(input, ct));

    [HttpPatch("{id}/activation")]
    public async Task<IActionResult> Activate(string id, SetActivation input, CancellationToken ct) =>
        ToResponse(await accounts.SetActivationAsync(id, input.Active!.Value, ct));

    [HttpPatch("{id}/role")]
    public async Task<IActionResult> SetRole(string id, SetUserRole input, CancellationToken ct) =>
        ToResponse(await accounts.SetRoleAsync(id, input.Role, ct));

    private IActionResult ToResponse(StaffResult result)
    {
        if (result.Outcome == StaffOutcome.Success)
            return result.User is null ? NoContent() : StatusCode(201, result.User);
        if (result.Outcome == StaffOutcome.Missing) return NotFound();
        if (result.Outcome == StaffOutcome.Protected) return Forbid();

        foreach (var error in result.Errors ?? [])
            ModelState.AddModelError("account", error);
        return ValidationProblem();
    }
}
