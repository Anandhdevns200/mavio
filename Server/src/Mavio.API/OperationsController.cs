using System.ComponentModel.DataAnnotations;
using Mavio.Application;
using Mavio.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Authorize(Roles = StaffRoles.Administrator)]
[AutoValidateAntiforgeryToken]
[Route("api/v1/admin")]
public sealed class OperationsController(IOperationsService operations) : ControllerBase
{
    [HttpGet("customers")]
    public Task<IReadOnlyList<CustomerView>> Customers(CancellationToken ct, [StringLength(150)] string? search = null,
        [Range(1, 100000)] int page = 1) => operations.CustomersAsync(search, page, ct);

    [HttpGet("customers/{id:guid}")]
    public async Task<IActionResult> Customer(Guid id, CancellationToken ct) =>
        await operations.CustomerDetailAsync(id, ct) is { } customer ? Ok(customer) : NotFound();

    [HttpPost("customers")]
    public async Task<IActionResult> CreateCustomer(CustomerInput input, CancellationToken ct)
    {
        var customer = (await operations.SaveCustomerAsync(null, input, ct))!;
        return CreatedAtAction(nameof(Customer), new { id = customer.Id }, customer);
    }

    [HttpPut("customers/{id:guid}")]
    public async Task<IActionResult> UpdateCustomer(Guid id, CustomerInput input, CancellationToken ct) =>
        await operations.SaveCustomerAsync(id, input, ct) is { } customer ? Ok(customer) : NotFound();

    [HttpGet("quotations")]
    public Task<IReadOnlyList<QuotationView>> Quotations(CancellationToken ct, [Range(1, 100000)] int page = 1) =>
        operations.QuotationsAsync(page, ct);

    [HttpGet("quotations/{id:guid}")]
    public async Task<IActionResult> Quotation(Guid id, CancellationToken ct) =>
        await operations.QuotationAsync(id, ct) is { } quotation ? Ok(quotation) : NotFound();

    [HttpPost("quotations")]
    public async Task<IActionResult> CreateQuotation(QuotationInput input, CancellationToken ct)
    {
        var quotation = await operations.CreateQuotationAsync(input, ct);
        return CreatedAtAction(nameof(Quotation), new { id = quotation.Id }, quotation);
    }

    [HttpPatch("quotations/{id:guid}/status")]
    public async Task<IActionResult> UpdateQuotation(Guid id, SetQuotationStatus input, CancellationToken ct) =>
        await operations.UpdateQuotationAsync(id, input.Status!.Value, ct) is { } quotation ? Ok(quotation) : NotFound();

    [HttpGet("projects")]
    public Task<IReadOnlyList<ProjectView>> Projects(CancellationToken ct, [Range(1, 100000)] int page = 1) =>
        operations.ProjectsAsync(page, ct);

    [HttpGet("projects/{id:guid}")]
    public async Task<IActionResult> Project(Guid id, CancellationToken ct) =>
        await operations.ProjectAsync(id, ct) is { } project ? Ok(project) : NotFound();

    [HttpPost("projects")]
    public async Task<IActionResult> CreateProject(ProjectInput input, CancellationToken ct)
    {
        var project = (await operations.SaveProjectAsync(null, input, ct))!;
        return CreatedAtAction(nameof(Project), new { id = project.Id }, project);
    }

    [HttpPut("projects/{id:guid}")]
    public async Task<IActionResult> UpdateProject(Guid id, ProjectInput input, CancellationToken ct) =>
        await operations.SaveProjectAsync(id, input, ct) is { } project ? Ok(project) : NotFound();

    [HttpPost("projects/{id:guid}/milestones")]
    public async Task<IActionResult> AddMilestone(Guid id, MilestoneInput input, CancellationToken ct) =>
        await operations.AddMilestoneAsync(id, input, ct) is { } project ? Ok(project) : NotFound();

    [HttpPatch("projects/{id:guid}/milestones/{milestoneId:guid}")]
    public async Task<IActionResult> UpdateMilestone(Guid id, Guid milestoneId, SetMilestone input, CancellationToken ct) =>
        await operations.SetMilestoneAsync(id, milestoneId, input.Completed!.Value, ct) is { } project ? Ok(project) : NotFound();
}

public sealed record SetQuotationStatus([Required, EnumDataType(typeof(QuotationStatus))] QuotationStatus? Status);
public sealed record SetMilestone([Required] bool? Completed);
