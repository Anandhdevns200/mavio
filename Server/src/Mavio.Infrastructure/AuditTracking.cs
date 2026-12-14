using Mavio.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Mavio.Infrastructure;

public interface IAuditContext
{
    string Actor { get; }
    string CorrelationId { get; }
}

public sealed record AuditLog(Guid Id, string Resource, string ResourceId, string Action, string Actor,
    string CorrelationId, DateTimeOffset CreatedAt);

public sealed record EmailNotificationLog(Guid Id, Guid EnquiryId, string RecipientKind,
    bool Delivered, DateTimeOffset AttemptedAt);

public sealed class AuditTracking(IAuditContext context, TimeProvider clock) : SaveChangesInterceptor
{
    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        RecordChanges(eventData.Context);
        return result;
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData eventData,
        InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        RecordChanges(eventData.Context);
        return ValueTask.FromResult(result);
    }

    private void RecordChanges(DbContext? db)
    {
        if (db is null) return;
        var changes = db.ChangeTracker.Entries()
            .Where(entry => entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .Select(entry => entry.Entity switch
            {
                Enquiry item => (nameof(Enquiry), item.Id.ToString(), entry.State),
                EnquiryHistory item => (nameof(EnquiryHistory), item.EnquiryId.ToString(), entry.State),
                Customer item => (nameof(Customer), item.Id.ToString(), entry.State),
                Quotation item => (nameof(Quotation), item.Id.ToString(), entry.State),
                Project item => (nameof(Project), item.Id.ToString(), entry.State),
                ProjectMilestone item => (nameof(ProjectMilestone), item.Id.ToString(), entry.State),
                Invoice item => (nameof(Invoice), item.Id.ToString(), entry.State),
                Payment item => (nameof(Payment), item.Id.ToString(), entry.State),
                IdentityUserRole<string> item => ("UserRole", item.UserId, entry.State),
                IdentityUser item when entry.State != EntityState.Modified ||
                    entry.Property(nameof(IdentityUser.SecurityStamp)).IsModified =>
                    ("StaffAccount", item.Id, entry.State),
                _ => ("", "", entry.State)
            })
            .Where(change => change.Item1.Length > 0)
            .Select(change => new AuditLog(Guid.NewGuid(), change.Item1, change.Item2, change.State.ToString(),
                context.Actor, context.CorrelationId, clock.GetUtcNow())).ToArray();
        db.AddRange(changes);
    }
}
