using System.ComponentModel.DataAnnotations;
using Mavio.Domain;

namespace Mavio.Application;

public sealed record CustomerInput(
    [Required, StringLength(150)] string Name,
    [StringLength(150)] string? Company,
    [Required, EmailAddress, StringLength(254)] string Email,
    [StringLength(40)] string? Phone);
public sealed record CustomerView(Guid Id, string Name, string Company, string Email, string Phone);
public sealed record CustomerDetail(CustomerView Customer, IReadOnlyList<QuotationView> Quotations,
    IReadOnlyList<ProjectView> Projects);
public sealed record QuotationLine(
    [Required, StringLength(300)] string Description,
    [Range(typeof(decimal), "0.01", "99999")] decimal Quantity,
    [Range(typeof(decimal), "0", "9999999")] decimal UnitPrice);
public sealed record QuotationInput(
    Guid CustomerId, [Required, RegularExpression("^[A-Z]{3}$")] string Currency, DateOnly ValidUntil,
    [Range(typeof(decimal), "0", "100")] decimal TaxRate,
    [Range(typeof(decimal), "0", "99999999999999")] decimal Discount,
    [Required, MinLength(1), MaxLength(50)] QuotationLine[] Items);
public sealed record QuotationView(Guid Id, Guid CustomerId, string Currency, DateOnly ValidUntil,
    QuotationStatus Status, decimal Subtotal, decimal Discount, decimal TaxRate, decimal Tax, decimal Total,
    IReadOnlyList<QuotationLine> Items);
public sealed record ProjectInput(Guid CustomerId, [Required, StringLength(150)] string Name,
    DateOnly Deadline, [EnumDataType(typeof(ProjectStatus))] ProjectStatus Status,
    [StringLength(4000)] string? Notes);
public sealed record MilestoneInput([Required, StringLength(150)] string Name, DateOnly DueOn);
public sealed record MilestoneView(Guid Id, string Name, DateOnly DueOn, bool Completed);
public sealed record ProjectView(Guid Id, Guid CustomerId, string Name, DateOnly Deadline, ProjectStatus Status,
    string Notes, IReadOnlyList<MilestoneView> Milestones);

public interface IOperationsRepository
{
    Task<IReadOnlyList<CustomerView>> CustomersAsync(string? search, int offset, CancellationToken ct);
    Task<Customer?> CustomerAsync(Guid id, CancellationToken ct);
    Task<IReadOnlyList<Quotation>> QuotationsAsync(Guid? customerId, int offset, CancellationToken ct);
    Task<IReadOnlyList<Project>> ProjectsAsync(Guid? customerId, int offset, CancellationToken ct);
    Task<Quotation?> QuotationAsync(Guid id, CancellationToken ct);
    Task<Project?> ProjectAsync(Guid id, CancellationToken ct);
    Task SaveAsync(Customer customer, bool isNew, CancellationToken ct);
    Task SaveAsync(Quotation quotation, bool isNew, CancellationToken ct);
    Task SaveAsync(Project project, bool isNew, CancellationToken ct);
}

public interface IOperationsService
{
    Task<IReadOnlyList<CustomerView>> CustomersAsync(string? search, int page, CancellationToken ct);
    Task<CustomerDetail?> CustomerDetailAsync(Guid id, CancellationToken ct);
    Task<CustomerView?> SaveCustomerAsync(Guid? id, CustomerInput input, CancellationToken ct);
    Task<IReadOnlyList<QuotationView>> QuotationsAsync(int page, CancellationToken ct);
    Task<QuotationView?> QuotationAsync(Guid id, CancellationToken ct);
    Task<QuotationView> CreateQuotationAsync(QuotationInput input, CancellationToken ct);
    Task<QuotationView?> UpdateQuotationAsync(Guid id, QuotationStatus status, CancellationToken ct);
    Task<IReadOnlyList<ProjectView>> ProjectsAsync(int page, CancellationToken ct);
    Task<ProjectView?> ProjectAsync(Guid id, CancellationToken ct);
    Task<ProjectView?> SaveProjectAsync(Guid? id, ProjectInput input, CancellationToken ct);
    Task<ProjectView?> AddMilestoneAsync(Guid id, MilestoneInput input, CancellationToken ct);
    Task<ProjectView?> SetMilestoneAsync(Guid id, Guid milestoneId, bool completed, CancellationToken ct);
}

public sealed class OperationsService(IOperationsRepository repository, TimeProvider clock) : IOperationsService
{
    public const int PageSize = 25;

    public Task<IReadOnlyList<CustomerView>> CustomersAsync(string? search, int page, CancellationToken ct) =>
        repository.CustomersAsync(search?.Trim(), (page - 1) * PageSize, ct);

    public async Task<CustomerDetail?> CustomerDetailAsync(Guid id, CancellationToken ct)
    {
        var customer = await repository.CustomerAsync(id, ct);
        if (customer is null) return null;
        var quotations = await repository.QuotationsAsync(id, 0, ct);
        var projects = await repository.ProjectsAsync(id, 0, ct);
        return new CustomerDetail(ToView(customer), quotations.Select(ToView).ToArray(), projects.Select(ToView).ToArray());
    }

    public async Task<CustomerView?> SaveCustomerAsync(Guid? id, CustomerInput input, CancellationToken ct)
    {
        var customer = id is { } key
            ? await repository.CustomerAsync(key, ct)
            : new Customer { Name = input.Name, Company = "", Email = input.Email, Phone = "", CreatedAt = clock.GetUtcNow() };
        if (customer is null) return null;
        customer.Name = input.Name.Trim();
        customer.Company = input.Company?.Trim() ?? "";
        customer.Email = input.Email.Trim();
        customer.Phone = input.Phone?.Trim() ?? "";
        await repository.SaveAsync(customer, id is null, ct);
        return ToView(customer);
    }

    public async Task<IReadOnlyList<QuotationView>> QuotationsAsync(int page, CancellationToken ct) =>
        (await repository.QuotationsAsync(null, (page - 1) * PageSize, ct)).Select(ToView).ToArray();

    public async Task<QuotationView?> QuotationAsync(Guid id, CancellationToken ct) =>
        await repository.QuotationAsync(id, ct) is { } quotation ? ToView(quotation) : null;

    public async Task<QuotationView> CreateQuotationAsync(QuotationInput input, CancellationToken ct)
    {
        await RequireCustomerAsync(input.CustomerId, ct);
        var now = clock.GetUtcNow();
        if (input.ValidUntil < DateOnly.FromDateTime(now.UtcDateTime))
            throw new EnquiryConflict("The quotation validity date must be today or later.");
        if (decimal.Round(input.Discount, 2) != input.Discount || decimal.Round(input.TaxRate, 2) != input.TaxRate ||
            input.Items.Any(item => item is null || decimal.Round(item.Quantity, 2) != item.Quantity ||
                decimal.Round(item.UnitPrice, 2) != item.UnitPrice))
            throw new EnquiryConflict("Quantities, prices, discount and tax rates allow at most two decimal places.");
        var quotation = new Quotation
        {
            CustomerId = input.CustomerId, Currency = input.Currency, ValidUntil = input.ValidUntil,
            Discount = input.Discount, TaxRate = input.TaxRate, CreatedAt = now
        };
        for (var position = 0; position < input.Items.Length; position++)
        {
            var item = input.Items[position];
            quotation.Items.Add(new QuotationItem(Guid.NewGuid(), quotation.Id, position, item.Description.Trim(),
                item.Quantity, item.UnitPrice));
        }
        if (quotation.Discount > quotation.Subtotal)
            throw new EnquiryConflict("The discount cannot exceed the subtotal.");
        await repository.SaveAsync(quotation, true, ct);
        return ToView(quotation);
    }

    public async Task<QuotationView?> UpdateQuotationAsync(Guid id, QuotationStatus status, CancellationToken ct)
    {
        var quotation = await repository.QuotationAsync(id, ct);
        if (quotation is null) return null;
        try { quotation.Advance(status, DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime)); }
        catch (InvalidOperationException exception) { throw new EnquiryConflict(exception.Message); }
        await repository.SaveAsync(quotation, false, ct);
        return ToView(quotation);
    }

    public async Task<IReadOnlyList<ProjectView>> ProjectsAsync(int page, CancellationToken ct) =>
        (await repository.ProjectsAsync(null, (page - 1) * PageSize, ct)).Select(ToView).ToArray();

    public async Task<ProjectView?> ProjectAsync(Guid id, CancellationToken ct) =>
        await repository.ProjectAsync(id, ct) is { } project ? ToView(project) : null;

    public async Task<ProjectView?> SaveProjectAsync(Guid? id, ProjectInput input, CancellationToken ct)
    {
        var project = id is { } key
            ? await repository.ProjectAsync(key, ct)
            : new Project { Name = input.Name, Notes = "", CreatedAt = clock.GetUtcNow() };
        if (project is null) return null;
        await RequireCustomerAsync(input.CustomerId, ct);
        if (input.Deadline == default || project.Milestones.Any(item => item.DueOn > input.Deadline))
            throw new EnquiryConflict("Provide a project deadline on or after all milestone dates.");
        project.CustomerId = input.CustomerId;
        project.Name = input.Name.Trim();
        project.Deadline = input.Deadline;
        project.Status = input.Status;
        project.Notes = input.Notes?.Trim() ?? "";
        await repository.SaveAsync(project, id is null, ct);
        return ToView(project);
    }

    public async Task<ProjectView?> AddMilestoneAsync(Guid id, MilestoneInput input, CancellationToken ct)
    {
        var project = await repository.ProjectAsync(id, ct);
        if (project is null) return null;
        if (input.DueOn == default || input.DueOn > project.Deadline)
            throw new EnquiryConflict("Provide a milestone due date on or before the project deadline.");
        if (project.Milestones.Count >= 100)
            throw new EnquiryConflict("This project already has 100 milestones.");
        project.Milestones.Add(new ProjectMilestone { ProjectId = id, Name = input.Name.Trim(), DueOn = input.DueOn });
        await repository.SaveAsync(project, false, ct);
        return ToView(project);
    }

    public async Task<ProjectView?> SetMilestoneAsync(Guid id, Guid milestoneId, bool completed, CancellationToken ct)
    {
        var project = await repository.ProjectAsync(id, ct);
        var milestone = project?.Milestones.SingleOrDefault(item => item.Id == milestoneId);
        if (project is null || milestone is null) return null;
        milestone.Completed = completed;
        await repository.SaveAsync(project, false, ct);
        return ToView(project);
    }

    private async Task RequireCustomerAsync(Guid id, CancellationToken ct)
    {
        if (await repository.CustomerAsync(id, ct) is null)
            throw new EnquiryConflict("Select an existing customer.");
    }

    private static CustomerView ToView(Customer customer) =>
        new(customer.Id, customer.Name, customer.Company, customer.Email, customer.Phone);

    private static QuotationView ToView(Quotation quote) =>
        new(quote.Id, quote.CustomerId, quote.Currency, quote.ValidUntil, quote.Status, quote.Subtotal, quote.Discount,
            quote.TaxRate, quote.Tax, quote.Total, quote.Items.OrderBy(item => item.Position)
                .Select(item => new QuotationLine(item.Description, item.Quantity, item.UnitPrice)).ToArray());

    private static ProjectView ToView(Project project) =>
        new(project.Id, project.CustomerId, project.Name, project.Deadline, project.Status, project.Notes,
            project.Milestones.OrderBy(item => item.DueOn).ThenBy(item => item.Id)
                .Select(item => new MilestoneView(item.Id, item.Name, item.DueOn, item.Completed)).ToArray());
}
