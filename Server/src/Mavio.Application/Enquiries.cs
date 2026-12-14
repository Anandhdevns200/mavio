using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text.Json;
using Mavio.Domain;

namespace Mavio.Application;

public sealed record SubmitEnquiry(
    [Required, StringLength(150)] string Name,
    [StringLength(150)] string? Company,
    [Required, EmailAddress, StringLength(254)] string Email,
    [StringLength(40)] string? Phone,
    [Required, StringLength(150)] string Service,
    [StringLength(100)] string? Budget,
    [Required, StringLength(4000, MinimumLength = 10)] string Description,
    [StringLength(100)] string? Timeline,
    [EnumDataType(typeof(EnquiryKind))] EnquiryKind Kind,
    [AllowedValues(true)] bool Consent,
    [StringLength(0)] string? Website);

public sealed record EnquiryReceipt(string Reference);
public sealed record EnquiryRow(Guid Id, string Reference, string Name, string Company, string Service,
    EnquiryStatus Status, DateTimeOffset CreatedAt);
public sealed record EnquiryDetail(EnquiryRow Summary, string Email, string Phone, string Budget,
    string Description, string Timeline, EnquiryKind Kind, Guid? CustomerId, IReadOnlyList<HistoryEntry> History);
public sealed record HistoryEntry(EnquiryStatus Status, string? Note, string Actor, DateTimeOffset CreatedAt);
public sealed record EnquiryPage(IReadOnlyList<EnquiryRow> Items, int Total, int Page, int PageSize);
public sealed record Dashboard(int TotalEnquiries, int NewEnquiries, int ConvertedLeads, int ActiveCustomers,
    int ActiveProjects, IReadOnlyList<QuotationValue> ApprovedQuotationValues, IReadOnlyList<QuotationValue> Revenue,
    IReadOnlyList<EnquiryRow> RecentEnquiries);
public sealed record QuotationValue(string Currency, decimal Total);
public sealed class EnquiryConflict(string message) : Exception(message);

public interface IEnquiryRepository
{
    Task<(Enquiry Enquiry, bool Created)> InsertAsync(Enquiry enquiry, CancellationToken cancellationToken);
    Task<Enquiry?> FindAsync(Guid id, bool tracked, CancellationToken cancellationToken);
    Task<EnquiryPage> ListAsync(string? search, EnquiryStatus? status, int page, int pageSize,
        bool oldestFirst, CancellationToken cancellationToken);
    Task<Dashboard> DashboardAsync(CancellationToken cancellationToken);
    Task SaveAsync(Customer? customer, CancellationToken cancellationToken);
}

public interface IEnquiryNotification
{
    Task SendAsync(Enquiry enquiry, CancellationToken cancellationToken);
}

public interface IEnquiryService
{
    Task<EnquiryReceipt> SubmitAsync(Guid key, SubmitEnquiry request, CancellationToken cancellationToken);
    Task<EnquiryDetail?> GetAsync(Guid id, CancellationToken cancellationToken);
    Task<EnquiryPage> ListAsync(string? search, EnquiryStatus? status, int page, int pageSize,
        bool oldestFirst, CancellationToken cancellationToken);
    Task<Dashboard> DashboardAsync(CancellationToken cancellationToken);
    Task<bool> UpdateAsync(Guid id, EnquiryStatus status, string? note, string actor, CancellationToken cancellationToken);
    Task<Guid?> ConvertAsync(Guid id, string actor, CancellationToken cancellationToken);
}

public sealed class EnquiryService(IEnquiryRepository repository, IEnquiryNotification notification, TimeProvider clock)
    : IEnquiryService
{
    public async Task<EnquiryReceipt> SubmitAsync(Guid key, SubmitEnquiry request, CancellationToken cancellationToken)
    {
        var enquiry = new Enquiry
        {
            SubmissionKey = key,
            PayloadHash = Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(request))),
            Reference = $"MAV-{Guid.NewGuid():N}".ToUpperInvariant(),
            Name = request.Name.Trim(),
            Company = request.Company?.Trim() ?? "",
            Email = request.Email.Trim(),
            Phone = request.Phone?.Trim() ?? "",
            Service = request.Service.Trim(),
            Budget = request.Budget?.Trim() ?? "",
            Description = request.Description.Trim(),
            Timeline = request.Timeline?.Trim() ?? "",
            Kind = request.Kind,
            CreatedAt = clock.GetUtcNow()
        };
        var result = await repository.InsertAsync(enquiry, cancellationToken);
        if (result.Enquiry.PayloadHash != enquiry.PayloadHash)
            throw new EnquiryConflict("This submission key was already used for a different request.");
        if (result.Created)
            await notification.SendAsync(result.Enquiry, cancellationToken);
        return new EnquiryReceipt(result.Enquiry.Reference);
    }

    public async Task<EnquiryDetail?> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var enquiry = await repository.FindAsync(id, false, cancellationToken);
        if (enquiry is null)
            return null;
        return new EnquiryDetail(new EnquiryRow(enquiry.Id, enquiry.Reference, enquiry.Name, enquiry.Company,
            enquiry.Service, enquiry.Status, enquiry.CreatedAt), enquiry.Email, enquiry.Phone, enquiry.Budget,
            enquiry.Description, enquiry.Timeline, enquiry.Kind, enquiry.CustomerId,
            enquiry.History.OrderByDescending(entry => entry.CreatedAt)
                .Select(entry => new HistoryEntry(entry.Status, entry.Note, entry.Actor, entry.CreatedAt)).ToArray());
    }

    public Task<EnquiryPage> ListAsync(string? search, EnquiryStatus? status, int page, int pageSize,
        bool oldestFirst, CancellationToken cancellationToken) =>
        repository.ListAsync(search?.Trim(), status, page, pageSize, oldestFirst, cancellationToken);

    public Task<Dashboard> DashboardAsync(CancellationToken cancellationToken) =>
        repository.DashboardAsync(cancellationToken);

    public async Task<bool> UpdateAsync(Guid id, EnquiryStatus status, string? note, string actor,
        CancellationToken cancellationToken)
    {
        var enquiry = await repository.FindAsync(id, true, cancellationToken);
        if (enquiry is null)
            return false;
        try { enquiry.Update(status, note?.Trim(), actor, clock.GetUtcNow()); }
        catch (InvalidOperationException exception) { throw new EnquiryConflict(exception.Message); }
        await repository.SaveAsync(null, cancellationToken);
        return true;
    }

    public async Task<Guid?> ConvertAsync(Guid id, string actor, CancellationToken cancellationToken)
    {
        var enquiry = await repository.FindAsync(id, true, cancellationToken);
        if (enquiry is null)
            return null;
        if (enquiry.CustomerId is { } existing)
            return existing;
        var customer = new Customer
        {
            Name = enquiry.Name, Company = enquiry.Company, Email = enquiry.Email,
            Phone = enquiry.Phone, CreatedAt = clock.GetUtcNow()
        };
        try { enquiry.Convert(customer.Id, actor, clock.GetUtcNow()); }
        catch (InvalidOperationException exception) { throw new EnquiryConflict(exception.Message); }
        await repository.SaveAsync(customer, cancellationToken);
        return customer.Id;
    }
}
