using System.ComponentModel.DataAnnotations;
using Mavio.Domain;

namespace Mavio.Application;

public sealed record PaymentInput([Required, StringLength(100)] string Reference, decimal Amount, DateOnly ReceivedOn);
public sealed record PaymentView(string Reference, decimal Amount, DateOnly ReceivedOn);
public sealed record InvoiceView(Guid Id, Guid QuotationId, string Currency, decimal Amount, decimal PaidAmount,
    IReadOnlyList<PaymentView> Payments);

public interface IBillingRepository
{
    Task<Invoice?> FindAsync(Guid quotationId, bool tracked, CancellationToken ct);
    Task<Invoice> InsertAsync(Invoice invoice, CancellationToken ct);
    Task SaveAsync(CancellationToken ct);
}

public interface IBillingService
{
    Task<InvoiceView?> GetAsync(Guid quotationId, CancellationToken ct);
    Task<InvoiceView?> IssueAsync(Guid quotationId, CancellationToken ct);
    Task<InvoiceView?> RecordPaymentAsync(Guid quotationId, PaymentInput input, CancellationToken ct);
}

public sealed class BillingService(IBillingRepository billing, IOperationsRepository operations, TimeProvider clock)
    : IBillingService
{
    public async Task<InvoiceView?> GetAsync(Guid quotationId, CancellationToken ct) =>
        await billing.FindAsync(quotationId, false, ct) is { } invoice ? ToView(invoice) : null;

    public async Task<InvoiceView?> IssueAsync(Guid quotationId, CancellationToken ct)
    {
        var existing = await billing.FindAsync(quotationId, false, ct);
        if (existing is not null) return ToView(existing);
        var quote = await operations.QuotationAsync(quotationId, ct);
        if (quote is null) return null;
        if (quote.Status != QuotationStatus.Approved)
            throw new EnquiryConflict("Approve the quotation before issuing an invoice.");
        return ToView(await billing.InsertAsync(new Invoice
        {
            QuotationId = quote.Id, CustomerId = quote.CustomerId, Currency = quote.Currency,
            Amount = quote.Total, CreatedAt = clock.GetUtcNow()
        }, ct));
    }

    public async Task<InvoiceView?> RecordPaymentAsync(Guid quotationId, PaymentInput input, CancellationToken ct)
    {
        var invoice = await billing.FindAsync(quotationId, true, ct);
        if (invoice is null) return null;
        var now = clock.GetUtcNow();
        if (input.ReceivedOn == default || input.ReceivedOn > DateOnly.FromDateTime(now.UtcDateTime))
            throw new EnquiryConflict("Provide a valid payment date that is today or earlier.");
        bool created;
        try { created = invoice.RecordPayment(input.Reference.Trim(), input.Amount, input.ReceivedOn, now); }
        catch (InvalidOperationException exception) { throw new EnquiryConflict(exception.Message); }
        if (created) await billing.SaveAsync(ct);
        return ToView(invoice);
    }

    private static InvoiceView ToView(Invoice invoice) =>
        new(invoice.Id, invoice.QuotationId, invoice.Currency, invoice.Amount, invoice.PaidAmount,
            invoice.Payments.OrderByDescending(item => item.ReceivedOn).ThenBy(item => item.Reference)
                .Select(item => new PaymentView(item.Reference, item.Amount, item.ReceivedOn)).ToArray());
}
