using Mavio.Domain;

public sealed class QuotationTests
{
    [Fact]
    public void RoundsLinesAndTaxBeforeComputingTotal()
    {
        var quote = new Quotation { CustomerId = Guid.NewGuid(), Currency = "INR", TaxRate = 10, Discount = 1 };
        quote.Items.Add(new QuotationItem(Guid.NewGuid(), quote.Id, 0, "Development", 1.25m, 10.02m));

        Assert.Equal(12.53m, quote.Subtotal);
        Assert.Equal(1.15m, quote.Tax);
        Assert.Equal(12.68m, quote.Total);
    }

    [Fact]
    public void RequiresSendingBeforeApprovalAndRejectsExpiredApproval()
    {
        var expiry = new DateOnly(2026, 12, 10);
        var quote = new Quotation { CustomerId = Guid.NewGuid(), Currency = "INR", ValidUntil = expiry };

        Assert.Throws<InvalidOperationException>(() => quote.Advance(QuotationStatus.Approved, expiry));
        quote.Advance(QuotationStatus.Sent, expiry);
        Assert.Throws<InvalidOperationException>(() => quote.Advance(QuotationStatus.Approved, expiry.AddDays(1)));
        quote.Advance(QuotationStatus.Approved, expiry);
        Assert.Equal(QuotationStatus.Approved, quote.Status);
    }
}
