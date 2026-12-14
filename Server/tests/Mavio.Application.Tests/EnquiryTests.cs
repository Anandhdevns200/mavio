using Mavio.Application;
using Mavio.Domain;

public sealed class EnquiryTests
{
    [Fact]
    public async Task DuplicateSubmissionReusesReferenceAndSendsOneNotification()
    {
        var repository = new Store();
        var notification = new Notification();
        var service = new EnquiryService(repository, notification, TimeProvider.System);
        var request = new SubmitEnquiry("Sample", "Company", "sample@example.test", null,
            "Custom development", null, "An example requirement.", null, EnquiryKind.Contact, true, null);
        var key = Guid.NewGuid();

        var first = await service.SubmitAsync(key, request, default);
        var retry = await service.SubmitAsync(key, request, default);
        Assert.Equal(first, retry);
        Assert.Equal(1, notification.Count);
        await Assert.ThrowsAsync<EnquiryConflict>(() => service.SubmitAsync(key, request with { Name = "Other" }, default));
    }

    private sealed class Notification : IEnquiryNotification
    {
        public int Count { get; private set; }
        public Task SendAsync(Enquiry enquiry, CancellationToken cancellationToken)
        {
            Count++;
            return Task.CompletedTask;
        }
    }

    private sealed class Store : IEnquiryRepository
    {
        private Enquiry? stored;

        public Task<(Enquiry Enquiry, bool Created)> InsertAsync(Enquiry enquiry, CancellationToken cancellationToken)
        {
            if (stored is not null) return Task.FromResult((stored, false));
            stored = enquiry;
            return Task.FromResult((enquiry, true));
        }

        public Task<Enquiry?> FindAsync(Guid id, bool tracked, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task<EnquiryPage> ListAsync(string? search, EnquiryStatus? status, int page, int pageSize,
            bool oldestFirst, CancellationToken cancellationToken) => throw new NotSupportedException();
        public Task<Dashboard> DashboardAsync(CancellationToken cancellationToken) => throw new NotSupportedException();
        public Task SaveAsync(Customer? customer, CancellationToken cancellationToken) => throw new NotSupportedException();
    }
}
