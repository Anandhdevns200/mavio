namespace Mavio.Domain;

public enum EnquiryStatus
{
    New, Contacted, InDiscussion, QuotationSent, Converted, Rejected, Closed
}

public enum EnquiryKind { Contact, Quotation }

public sealed class Enquiry
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required Guid SubmissionKey { get; init; }
    public required string Reference { get; init; }
    public required string PayloadHash { get; init; }
    public required string Name { get; init; }
    public required string Company { get; init; }
    public required string Email { get; init; }
    public required string Phone { get; init; }
    public required string Service { get; init; }
    public required string Budget { get; init; }
    public required string Description { get; init; }
    public required string Timeline { get; init; }
    public EnquiryKind Kind { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public EnquiryStatus Status { get; private set; }
    public Guid? CustomerId { get; private set; }
    public List<EnquiryHistory> History { get; } = [];

    public void Update(EnquiryStatus status, string? note, string actor, DateTimeOffset now)
    {
        if (status == EnquiryStatus.Converted && CustomerId is null)
            throw new InvalidOperationException("Convert the enquiry through the customer conversion action.");
        if (CustomerId is not null && status is not (EnquiryStatus.Converted or EnquiryStatus.Closed))
            throw new InvalidOperationException("A converted enquiry can only be closed or marked converted.");
        if (status == Status && string.IsNullOrWhiteSpace(note))
            return;

        Status = status;
        History.Add(new EnquiryHistory(Guid.NewGuid(), Id, status, note, actor, now));
    }

    public void Convert(Guid customerId, string actor, DateTimeOffset now)
    {
        if (CustomerId is not null || Status is EnquiryStatus.Closed or EnquiryStatus.Rejected)
            throw new InvalidOperationException("This enquiry cannot be converted.");
        CustomerId = customerId;
        Update(EnquiryStatus.Converted, "Customer created.", actor, now);
    }
}

public sealed record EnquiryHistory(Guid Id, Guid EnquiryId, EnquiryStatus Status, string? Note,
    string Actor, DateTimeOffset CreatedAt);

public sealed class Customer
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Name { get; set; }
    public required string Company { get; set; }
    public required string Email { get; set; }
    public required string Phone { get; set; }
    public DateTimeOffset CreatedAt { get; init; }
}
