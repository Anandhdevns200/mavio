using Mavio.Application;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Authorize(Roles = StaffRoles.Administrator)]
[AutoValidateAntiforgeryToken]
[Route("api/v1/admin/quotations/{quotationId:guid}/invoice")]
public sealed class BillingController(IBillingService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Invoice(Guid quotationId, CancellationToken ct) =>
        await service.GetAsync(quotationId, ct) is { } invoice ? Ok(invoice) : NotFound();

    [HttpPost]
    public async Task<IActionResult> Issue(Guid quotationId, CancellationToken ct) =>
        await service.IssueAsync(quotationId, ct) is { } invoice
            ? CreatedAtAction(nameof(Invoice), new { quotationId }, invoice) : NotFound();

    [HttpPost("payments")]
    public async Task<IActionResult> Payment(Guid quotationId, PaymentInput input, CancellationToken ct) =>
        await service.RecordPaymentAsync(quotationId, input, ct) is { } invoice ? Ok(invoice) : NotFound();
}
