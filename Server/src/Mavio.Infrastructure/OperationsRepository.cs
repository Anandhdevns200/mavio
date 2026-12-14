using Mavio.Application;
using Mavio.Domain;
using Microsoft.EntityFrameworkCore;

namespace Mavio.Infrastructure;

public sealed class OperationsRepository(MavioDbContext db) : IOperationsRepository
{
    public async Task<IReadOnlyList<CustomerView>> CustomersAsync(string? search, int offset, CancellationToken ct)
    {
        var query = db.Customers.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLowerInvariant();
            query = query.Where(item => item.Name.ToLower().Contains(term) || item.Company.ToLower().Contains(term));
        }
        return await query.OrderBy(item => item.Name).ThenBy(item => item.Id)
            .Skip(offset).Take(OperationsService.PageSize)
            .Select(item => new CustomerView(item.Id, item.Name, item.Company, item.Email, item.Phone)).ToListAsync(ct);
    }

    public Task<Customer?> CustomerAsync(Guid id, CancellationToken ct) =>
        db.Customers.SingleOrDefaultAsync(item => item.Id == id, ct);

    public async Task<IReadOnlyList<Quotation>> QuotationsAsync(Guid? customerId, int offset, CancellationToken ct)
    {
        var query = db.Quotations.AsNoTracking();
        if (customerId.HasValue) query = query.Where(item => item.CustomerId == customerId.Value);
        return await query.OrderByDescending(item => item.CreatedAt).ThenBy(item => item.Id)
            .Skip(offset).Take(OperationsService.PageSize).Include(item => item.Items).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Project>> ProjectsAsync(Guid? customerId, int offset, CancellationToken ct)
    {
        var query = db.Projects.AsNoTracking();
        if (customerId.HasValue) query = query.Where(item => item.CustomerId == customerId.Value);
        return await query.OrderByDescending(item => item.CreatedAt).ThenBy(item => item.Id)
            .Skip(offset).Take(OperationsService.PageSize).Include(item => item.Milestones).ToListAsync(ct);
    }

    public Task<Quotation?> QuotationAsync(Guid id, CancellationToken ct) =>
        db.Quotations.Include(item => item.Items).SingleOrDefaultAsync(item => item.Id == id, ct);

    public Task<Project?> ProjectAsync(Guid id, CancellationToken ct) =>
        db.Projects.Include(item => item.Milestones).SingleOrDefaultAsync(item => item.Id == id, ct);

    public Task SaveAsync(Customer customer, bool isNew, CancellationToken ct)
    {
        if (isNew) db.Customers.Add(customer);
        return CommitAsync(ct);
    }

    public Task SaveAsync(Quotation quotation, bool isNew, CancellationToken ct)
    {
        if (isNew) db.Quotations.Add(quotation);
        return CommitAsync(ct);
    }

    public Task SaveAsync(Project project, bool isNew, CancellationToken ct)
    {
        if (isNew) db.Projects.Add(project);
        else
        {
            db.ChangeTracker.DetectChanges();
            if (db.ChangeTracker.Entries<ProjectMilestone>().Any(entry => entry.State != EntityState.Unchanged))
                db.Entry(project).Property(item => item.Status).IsModified = true;
        }
        return CommitAsync(ct);
    }

    private async Task CommitAsync(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException)
        {
            throw new EnquiryConflict("This record was changed by another user. Refresh and try again.");
        }
    }
}
