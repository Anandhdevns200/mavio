using System.Linq.Expressions;
using Mavio.Application;
using Mavio.Domain;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Mavio.Infrastructure;

public sealed class EnquiryRepository(MavioDbContext db) : IEnquiryRepository
{
    private static readonly Expression<Func<Enquiry, EnquiryRow>> ToRow = item =>
        new EnquiryRow(item.Id, item.Reference, item.Name, item.Company, item.Service, item.Status, item.CreatedAt);

    public async Task<(Enquiry Enquiry, bool Created)> InsertAsync(Enquiry enquiry, CancellationToken cancellationToken)
    {
        db.Enquiries.Add(enquiry);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return (enquiry, true);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
            { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "uq_enquiry_submission" })
        {
            db.Entry(enquiry).State = EntityState.Detached;
            return (await db.Enquiries.AsNoTracking().SingleAsync(
                item => item.SubmissionKey == enquiry.SubmissionKey, cancellationToken), false);
        }
    }

    public Task<Enquiry?> FindAsync(Guid id, bool tracked, CancellationToken cancellationToken)
    {
        var query = tracked ? db.Enquiries : db.Enquiries.AsNoTracking();
        return query.Include(item => item.History).SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
    }

    public async Task<EnquiryPage> ListAsync(string? search, EnquiryStatus? status, int page, int pageSize,
        bool oldestFirst, CancellationToken cancellationToken)
    {
        var query = db.Enquiries.AsNoTracking();
        if (status.HasValue)
            query = query.Where(item => item.Status == status.Value);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = "%" + search.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
            query = query.Where(item => EF.Functions.ILike(item.Reference, pattern) ||
                EF.Functions.ILike(item.Name, pattern) || EF.Functions.ILike(item.Company, pattern));
        }

        var total = await query.CountAsync(cancellationToken);
        var sorted = oldestFirst ? query.OrderBy(item => item.CreatedAt) : query.OrderByDescending(item => item.CreatedAt);
        var items = await sorted.ThenBy(item => item.Id).Skip((page - 1) * pageSize).Take(pageSize)
            .Select(ToRow).ToListAsync(cancellationToken);
        return new EnquiryPage(items, total, page, pageSize);
    }

    public async Task<Dashboard> DashboardAsync(CancellationToken cancellationToken)
    {
        var enquiries = db.Enquiries.AsNoTracking();
        var revenue = await db.Invoices.AsNoTracking().Where(item => item.PaidAmount > 0)
            .GroupBy(item => item.Currency).Select(group => new QuotationValue(group.Key, group.Sum(item => item.PaidAmount)))
            .ToListAsync(cancellationToken);
        var approved = await db.Quotations.AsNoTracking().Where(item => item.Status == QuotationStatus.Approved)
            .Select(item => new
            {
                item.Currency,
                item.TaxRate,
                item.Discount,
                Subtotal = item.Items.Sum(line => Math.Round(line.Quantity * line.UnitPrice, 2))
            }).GroupBy(item => item.Currency)
            .Select(group => new QuotationValue(group.Key, group.Sum(item => item.Subtotal - item.Discount +
                Math.Round((item.Subtotal - item.Discount) * item.TaxRate / 100, 2))))
            .ToListAsync(cancellationToken);
        return new Dashboard(
            await enquiries.CountAsync(cancellationToken),
            await enquiries.CountAsync(item => item.Status == EnquiryStatus.New, cancellationToken),
            await enquiries.CountAsync(item => item.CustomerId != null, cancellationToken),
            await db.Customers.CountAsync(cancellationToken),
            await db.Projects.CountAsync(item => item.Status == ProjectStatus.Active, cancellationToken),
            approved,
            revenue,
            await enquiries.OrderByDescending(item => item.CreatedAt).ThenBy(item => item.Id)
                .Take(10).Select(ToRow).ToListAsync(cancellationToken));
    }

    public async Task SaveAsync(Customer? customer, CancellationToken cancellationToken)
    {
        if (customer is not null)
            db.Customers.Add(customer);
        db.ChangeTracker.DetectChanges();
        if (db.ChangeTracker.Entries<EnquiryHistory>().Any(entry => entry.State == EntityState.Added))
            db.ChangeTracker.Entries<Enquiry>().Single().Property(item => item.Status).IsModified = true;
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new EnquiryConflict("The enquiry was updated by another user. Refresh and retry.");
        }
    }
}
