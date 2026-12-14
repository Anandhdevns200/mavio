namespace Mavio.Domain;

public enum QuotationStatus { Draft, Sent, Approved, Rejected }
public enum ProjectStatus { Planned, Active, Completed, OnHold }

public sealed class Quotation
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required Guid CustomerId { get; init; }
    public required string Currency { get; init; }
    public DateOnly ValidUntil { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public decimal TaxRate { get; init; }
    public decimal Discount { get; init; }
    public QuotationStatus Status { get; private set; }
    public List<QuotationItem> Items { get; } = [];
    public decimal Subtotal => Items.Sum(item => item.Amount);
    public decimal Tax => Round((Subtotal - Discount) * TaxRate / 100);
    public decimal Total => Subtotal - Discount + Tax;

    public void Advance(QuotationStatus status, DateOnly today)
    {
        if (Status == status) return;
        var allowed = (Status, status) switch
        {
            (QuotationStatus.Draft, QuotationStatus.Sent) => today <= ValidUntil,
            (QuotationStatus.Sent, QuotationStatus.Approved) => today <= ValidUntil,
            (QuotationStatus.Sent, QuotationStatus.Rejected) => true,
            _ => false
        };
        if (!allowed) throw new InvalidOperationException("This quotation cannot move to the requested status.");
        Status = status;
    }

    internal static decimal Round(decimal value) => decimal.Round(value, 2, MidpointRounding.AwayFromZero);
}

public sealed record QuotationItem(Guid Id, Guid QuotationId, int Position, string Description, decimal Quantity,
    decimal UnitPrice)
{
    public decimal Amount => Quotation.Round(Quantity * UnitPrice);
}

public sealed class Project
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid CustomerId { get; set; }
    public required string Name { get; set; }
    public DateOnly Deadline { get; set; }
    public ProjectStatus Status { get; set; }
    public required string Notes { get; set; }
    public DateTimeOffset CreatedAt { get; init; }
    public List<ProjectMilestone> Milestones { get; } = [];
}

public sealed class ProjectMilestone
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid ProjectId { get; init; }
    public required string Name { get; init; }
    public DateOnly DueOn { get; init; }
    public bool Completed { get; set; }
}
