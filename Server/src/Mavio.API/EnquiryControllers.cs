using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Mavio.Application;
using Mavio.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

[ApiController]
[Route("api/v1/enquiries")]
public sealed class EnquiriesController(IEnquiryService service) : ControllerBase
{
    [HttpPost]
    [EnableRateLimiting("public-write")]
    [RequestSizeLimit(65536)]
    public async Task<ActionResult<EnquiryReceipt>> Submit(SubmitEnquiry request,
        [FromHeader(Name = "Idempotency-Key")] Guid key, CancellationToken cancellationToken)
    {
        if (key == Guid.Empty)
            return Problem(statusCode: 400, detail: "Provide a non-empty UUID in Idempotency-Key.");
        if (request.Description.Trim().Length < 10)
            return Problem(statusCode: 400, detail: "Provide at least 10 characters of project description.");
        return StatusCode(201, await service.SubmitAsync(key, request, cancellationToken));
    }
}

[ApiController]
[Authorize(Roles = StaffRoles.EnquiryAccess)]
[AutoValidateAntiforgeryToken]
[Route("api/v1/admin")]
public sealed class AdminEnquiriesController(IEnquiryService service) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<Dashboard> Dashboard(CancellationToken cancellationToken)
    {
        var metrics = await service.DashboardAsync(cancellationToken);
        return User.IsInRole(StaffRoles.Administrator) ? metrics : metrics with { ApprovedQuotationValues = [], Revenue = [] };
    }

    [HttpGet("enquiries")]
    public async Task<ActionResult<EnquiryPage>> List(CancellationToken cancellationToken,
        [StringLength(150)] string? search = null, EnquiryStatus? status = null,
        [Range(1, 100000)] int page = 1, [Range(1, 100)] int pageSize = 20, bool oldestFirst = false)
    {
        if (status.HasValue && !Enum.IsDefined(status.Value)) return BadRequest();
        return Ok(await service.ListAsync(search, status, page, pageSize, oldestFirst, cancellationToken));
    }

    [HttpGet("enquiries/{id:guid}")]
    public async Task<ActionResult<EnquiryDetail>> Detail(Guid id, CancellationToken cancellationToken)
    {
        var enquiry = await service.GetAsync(id, cancellationToken);
        return enquiry is null ? NotFound() : Ok(enquiry);
    }

    [HttpPatch("enquiries/{id:guid}/status")]
    [Authorize(Roles = StaffRoles.EnquiryWrite)]
    public async Task<IActionResult> Update(Guid id, UpdateEnquiry request, CancellationToken cancellationToken)
    {
        return await service.UpdateAsync(id, request.Status!.Value, request.Note, Actor, cancellationToken)
            ? NoContent() : NotFound();
    }

    [HttpPost("enquiries/{id:guid}/convert")]
    [Authorize(Roles = StaffRoles.EnquiryWrite)]
    public async Task<IActionResult> Convert(Guid id, CancellationToken cancellationToken)
    {
        var customerId = await service.ConvertAsync(id, Actor, cancellationToken);
        return customerId is null ? NotFound() : Ok(new { customerId });
    }

    private string Actor => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
}

public sealed record UpdateEnquiry([Required, EnumDataType(typeof(EnquiryStatus))] EnquiryStatus? Status,
    [StringLength(2000)] string? Note);
