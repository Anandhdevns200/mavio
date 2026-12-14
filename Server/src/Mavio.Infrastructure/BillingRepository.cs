using Mavio.Application;
using Mavio.Domain;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Mavio.Infrastructure;

public sealed class BillingRepository(MavioDbContext db) : IBillingRepository
{
    public Task<Invoice?> FindAsync(Guid quotationId, bool tracked, CancellationToken ct)
    {
        var query = tracked ? db.Invoices : db.Invoices.AsNoTracking();
        return query.Include(item => item.Payments).SingleOrDefaultAsync(item => item.QuotationId == quotationId, ct);
    }

    public async Task<Invoice> InsertAsync(Invoice invoice, CancellationToken ct)
    {
        db.Invoices.Add(invoice);
        try
        {
            await db.SaveChangesAsync(ct);
            return invoice;
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
            { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "uq_invoice_quotation" })
        {
            db.Entry(invoice).State = EntityState.Detached;
            return (await FindAsync(invoice.QuotationId, false, ct))!;
        }
    }

    public async Task SaveAsync(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException)
        {
            throw new EnquiryConflict("The invoice changed while the payment was being recorded. Refresh and retry.");
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
            { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "uq_payment_reference" })
        {
            throw new EnquiryConflict("This payment reference was recorded concurrently. Refresh and retry.");
        }
    }
}
