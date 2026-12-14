namespace Mavio.Domain;

public sealed class Invoice
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required Guid QuotationId { get; init; }
    public required Guid CustomerId { get; init; }
    public required string Currency { get; init; }
    public decimal Amount { get; init; }
    public decimal PaidAmount { get; private set; }
    public DateTimeOffset CreatedAt { get; init; }
    public List<Payment> Payments { get; } = [];

    public bool RecordPayment(string reference, decimal amount, DateOnly receivedOn, DateTimeOffset now)
    {
        var existing = Payments.SingleOrDefault(item => item.Reference == reference);
        if (existing is not null)
        {
            if (existing.Amount == amount && existing.ReceivedOn == receivedOn) return false;
            throw new InvalidOperationException("This payment reference is already in use.");
        }
        if (amount <= 0 || Quotation.Round(amount) != amount || amount > Amount - PaidAmount)
            throw new InvalidOperationException("The payment amount must be positive, use two decimal places and fit the outstanding balance.");
        PaidAmount += amount;
        Payments.Add(new Payment(Guid.NewGuid(), Id, reference, amount, receivedOn, now));
        return true;
    }
}

public sealed record Payment(Guid Id, Guid InvoiceId, string Reference, decimal Amount, DateOnly ReceivedOn,
    DateTimeOffset RecordedAt);
