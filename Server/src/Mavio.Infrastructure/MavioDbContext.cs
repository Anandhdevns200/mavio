using Mavio.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Mavio.Infrastructure;

public sealed class MavioDbContext(DbContextOptions<MavioDbContext> options)
    : IdentityDbContext<IdentityUser>(options)
{
    public DbSet<Enquiry> Enquiries => Set<Enquiry>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Quotation> Quotations => Set<Quotation>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<Invoice> Invoices => Set<Invoice>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        var enquiry = builder.Entity<Enquiry>();
        enquiry.Property<uint>("Version").IsRowVersion();
        enquiry.HasIndex(item => item.SubmissionKey).IsUnique().HasDatabaseName("uq_enquiry_submission");
        enquiry.HasIndex(item => item.Reference).IsUnique();
        enquiry.HasIndex(item => new { item.Status, item.CreatedAt });
        enquiry.HasIndex(item => item.CustomerId).IsUnique();
        enquiry.HasOne<Customer>().WithOne().HasForeignKey<Enquiry>(item => item.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);
        enquiry.HasMany(item => item.History).WithOne().HasForeignKey(item => item.EnquiryId);
        enquiry.Property(item => item.Name).HasMaxLength(150);
        enquiry.Property(item => item.Company).HasMaxLength(150);
        enquiry.Property(item => item.Email).HasMaxLength(254);
        enquiry.Property(item => item.Phone).HasMaxLength(40);
        enquiry.Property(item => item.Service).HasMaxLength(150);
        enquiry.Property(item => item.Budget).HasMaxLength(100);
        enquiry.Property(item => item.Description).HasMaxLength(4000);
        enquiry.Property(item => item.Timeline).HasMaxLength(100);
        enquiry.Property(item => item.Reference).HasMaxLength(36);
        enquiry.Property(item => item.PayloadHash).HasMaxLength(64);
        builder.Entity<EnquiryHistory>().Property(item => item.Note).HasMaxLength(2000);
        builder.Entity<EnquiryHistory>().Property(item => item.Id).ValueGeneratedNever();

        var customer = builder.Entity<Customer>();
        customer.Property<uint>("Version").IsRowVersion();
        customer.Property(item => item.Name).HasMaxLength(150);
        customer.Property(item => item.Company).HasMaxLength(150);
        customer.Property(item => item.Email).HasMaxLength(254);
        customer.Property(item => item.Phone).HasMaxLength(40);

        var quotation = builder.Entity<Quotation>();
        quotation.Property<uint>("Version").IsRowVersion();
        quotation.Property(item => item.Currency).HasMaxLength(3);
        quotation.Property(item => item.TaxRate).HasPrecision(5, 2);
        quotation.Property(item => item.Discount).HasPrecision(16, 2);
        quotation.HasOne<Customer>().WithMany().HasForeignKey(item => item.CustomerId).OnDelete(DeleteBehavior.Restrict);
        quotation.HasMany(item => item.Items).WithOne().HasForeignKey(item => item.QuotationId);
        var quotationItem = builder.Entity<QuotationItem>();
        quotationItem.Property(item => item.Description).HasMaxLength(300);
        quotationItem.Property(item => item.Quantity).HasPrecision(7, 2);
        quotationItem.Property(item => item.UnitPrice).HasPrecision(9, 2);
        quotationItem.HasIndex(item => new { item.QuotationId, item.Position }).IsUnique();

        var project = builder.Entity<Project>();
        project.Property<uint>("Version").IsRowVersion();
        project.HasIndex(item => item.Status);
        project.Property(item => item.Name).HasMaxLength(150);
        project.Property(item => item.Notes).HasMaxLength(4000);
        project.HasOne<Customer>().WithMany().HasForeignKey(item => item.CustomerId).OnDelete(DeleteBehavior.Restrict);
        project.HasMany(item => item.Milestones).WithOne().HasForeignKey(item => item.ProjectId);
        var milestone = builder.Entity<ProjectMilestone>();
        milestone.Property(item => item.Id).ValueGeneratedNever();
        milestone.Property(item => item.Name).HasMaxLength(150);

        var invoice = builder.Entity<Invoice>();
        invoice.Property<uint>("Version").IsRowVersion();
        invoice.Property(item => item.Currency).HasMaxLength(3);
        invoice.Property(item => item.Amount).HasPrecision(16, 2);
        invoice.Property(item => item.PaidAmount).HasPrecision(16, 2);
        invoice.HasOne<Customer>().WithMany().HasForeignKey(item => item.CustomerId).OnDelete(DeleteBehavior.Restrict);
        invoice.HasOne<Quotation>().WithOne().HasForeignKey<Invoice>(item => item.QuotationId)
            .OnDelete(DeleteBehavior.Restrict);
        invoice.HasIndex(item => item.QuotationId).IsUnique().HasDatabaseName("uq_invoice_quotation");
        invoice.HasMany(item => item.Payments).WithOne().HasForeignKey(item => item.InvoiceId)
            .OnDelete(DeleteBehavior.Restrict);
        invoice.ToTable(table => table.HasCheckConstraint("ck_invoice_balance", "\"PaidAmount\" >= 0 AND \"PaidAmount\" <= \"Amount\""));
        var payment = builder.Entity<Payment>();
        payment.Property(item => item.Id).ValueGeneratedNever();
        payment.Property(item => item.Reference).HasMaxLength(100);
        payment.Property(item => item.Amount).HasPrecision(16, 2);
        payment.HasIndex(item => new { item.InvoiceId, item.Reference }).IsUnique().HasDatabaseName("uq_payment_reference");

        var audit = builder.Entity<AuditLog>();
        audit.ToTable("AuditLogs");
        audit.Property(item => item.Resource).HasMaxLength(50);
        audit.Property(item => item.ResourceId).HasMaxLength(256);
        audit.Property(item => item.Actor).HasMaxLength(256);
        audit.Property(item => item.Action).HasMaxLength(20);
        audit.Property(item => item.CorrelationId).HasMaxLength(128);
        audit.HasIndex(item => new { item.Resource, item.ResourceId, item.CreatedAt });
        var delivery = builder.Entity<EmailNotificationLog>();
        delivery.ToTable("EmailNotificationLogs");
        delivery.Property(item => item.RecipientKind).HasMaxLength(20);
        delivery.HasOne<Enquiry>().WithMany().HasForeignKey(item => item.EnquiryId);
        delivery.HasIndex(item => new { item.EnquiryId, item.AttemptedAt });
    }
}
