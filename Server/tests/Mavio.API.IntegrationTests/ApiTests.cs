using System.Net;
using System.Net.Http.Json;
using Mavio.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

public sealed class ApiTests
{
    private const string TestEmail = "admin@example.test";
    private const string TestPassword = "Temporary.Test.2026!";

    [Fact]
    public async Task PublicCatalogIsAvailableAndAdminIsProtected()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/v1/services")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/v1/admin/enquiries")).StatusCode);
    }

    [Fact]
    public async Task RenderIngressSupportsSecureAntiforgeryCookies()
    {
        await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseEnvironment("Production")
                .UseSetting("Mavio:EdgeTerminatesTls", "true")
                .UseSetting("Mavio:TrustEdgeProto", "true"));
        using var client = factory.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/session/csrf");
        request.Headers.Add("X-Forwarded-Proto", "https");
        using var response = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(response.Headers.GetValues("Set-Cookie"),
            cookie => cookie.Contains("; secure", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task RejectsMissingConsentAndMissingCsrfBeforeDatabaseAccess()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.BadRequest, (await Submit(client, Guid.NewGuid(), false)).StatusCode);
        var login = await client.PostAsJsonAsync("/api/v1/admin/session", new { email = TestEmail, password = TestPassword });
        Assert.Equal(HttpStatusCode.BadRequest, login.StatusCode);
    }

    [PostgresFact]
    public async Task PersistsOneEnquiryAndSupportsAdminStatusChangeAndConversion()
    {
        var connection = Environment.GetEnvironmentVariable("MAVIO_TEST_CONNECTION")!;
        await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseSetting("ConnectionStrings:Mavio", connection)
                .UseSetting("Smtp:Host", "127.0.0.1")
                .UseSetting("Smtp:Port", "1")
                .UseSetting("Smtp:From", "relay@example.test"));
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<MavioDbContext>();
            await db.Database.MigrateAsync();
            var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            foreach (var role in new[] { "Administrator", "EnquiryViewer", "EnquiryOperator" })
            {
                if (!await roles.RoleExistsAsync(role))
                    Assert.True((await roles.CreateAsync(new IdentityRole(role))).Succeeded);
            }
            var users = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
            if (await users.FindByEmailAsync(TestEmail) is null)
            {
                var user = new IdentityUser { UserName = TestEmail, Email = TestEmail };
                Assert.True((await users.CreateAsync(user, TestPassword)).Succeeded);
                Assert.True((await users.AddToRoleAsync(user, "Administrator")).Succeeded);
            }
        }

        using var client = factory.CreateClient();
        var key = Guid.NewGuid();
        var first = await Submit(client, key, true);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        var retry = await Submit(client, key, true);
        var receipt = (await first.Content.ReadFromJsonAsync<Receipt>())!;
        Assert.Equal(receipt, await retry.Content.ReadFromJsonAsync<Receipt>());
        await SetCsrf(client);
        var login = await client.PostAsJsonAsync("/api/v1/admin/session", new { email = TestEmail, password = TestPassword });
        Assert.Equal(HttpStatusCode.NoContent, login.StatusCode);
        await SetCsrf(client);
        var page = await client.GetFromJsonAsync<SearchResult>("/api/v1/admin/enquiries?search=" + receipt.Reference);
        var enquiry = Assert.Single(page!.Items);
        var status = await client.PatchAsJsonAsync($"/api/v1/admin/enquiries/{enquiry.Id}/status",
            new { status = "Contacted", note = "Validated integration test." });
        Assert.Equal(HttpStatusCode.NoContent, status.StatusCode);
        var converted = await client.PostAsJsonAsync($"/api/v1/admin/enquiries/{enquiry.Id}/convert", new { });
        Assert.Equal(HttpStatusCode.OK, converted.StatusCode);
        var conversion = (await converted.Content.ReadFromJsonAsync<Conversion>())!;
        await VerifyBilling(client, conversion.CustomerId);
        await VerifyProject(client, conversion.CustomerId);
        await VerifyStaff(client, factory, enquiry.Id);
        var dashboard = await client.GetFromJsonAsync<Overview>("/api/v1/admin/dashboard");
        Assert.Contains(dashboard!.Revenue, item => item.Currency == "INR" && item.Total >= 20);
        await using var verification = factory.Services.CreateAsyncScope();
        var store = verification.ServiceProvider.GetRequiredService<MavioDbContext>();
        var attempt = await store.Set<EmailNotificationLog>().SingleAsync(item => item.EnquiryId == enquiry.Id);
        Assert.False(attempt.Delivered);
        Assert.True(await store.Set<AuditLog>().AnyAsync(item =>
            item.Resource == "Enquiry" && item.ResourceId == enquiry.Id.ToString() &&
            item.Action == "Modified" && item.Actor != "anonymous"));
    }

    private static async Task VerifyProject(HttpClient client, Guid customerId)
    {
        var deadline = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(5);
        var created = await client.PostAsJsonAsync("/api/v1/admin/projects",
            new { customerId, name = "Internal portal", deadline, status = "Active", notes = "Integration check." });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var project = (await created.Content.ReadFromJsonAsync<IdentityResultDto>())!;
        var path = $"/api/v1/admin/projects/{project.Id}/milestones";
        var added = await client.PostAsJsonAsync(path, new { name = "Review", dueOn = deadline.AddDays(-1) });
        Assert.Equal(HttpStatusCode.OK, added.StatusCode);
        var milestone = Assert.Single((await added.Content.ReadFromJsonAsync<ProjectResult>())!.Milestones);
        var completed = await client.PatchAsJsonAsync(path + "/" + milestone.Id, new { completed = true });
        Assert.Equal(HttpStatusCode.OK, completed.StatusCode);
        Assert.True(Assert.Single((await completed.Content.ReadFromJsonAsync<ProjectResult>())!.Milestones).Completed);
    }

    private static async Task VerifyStaff(HttpClient admin, WebApplicationFactory<Program> factory, Guid enquiryId)
    {
        var email = $"staff-{Guid.NewGuid():N}@example.test";
        var signup = await admin.PostAsJsonAsync("/api/v1/admin/users",
            new { email, password = TestPassword, role = "EnquiryViewer" });
        Assert.Equal(HttpStatusCode.Created, signup.StatusCode);
        var staff = (await signup.Content.ReadFromJsonAsync<StaffResultDto>())!;
        using var viewer = factory.CreateClient();
        await SetCsrf(viewer);
        var login = await viewer.PostAsJsonAsync("/api/v1/admin/session", new { email, password = TestPassword });
        Assert.Equal(HttpStatusCode.NoContent, login.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await viewer.GetAsync($"/api/v1/admin/enquiries/{enquiryId}")).StatusCode);
        await SetCsrf(viewer);
        var denied = await viewer.PatchAsJsonAsync($"/api/v1/admin/enquiries/{enquiryId}/status",
            new { status = "Closed" });
        Assert.Equal(HttpStatusCode.Forbidden, denied.StatusCode);
        var promoted = await admin.PatchAsJsonAsync($"/api/v1/admin/users/{staff.Id}/role",
            new { role = "EnquiryOperator" });
        Assert.Equal(HttpStatusCode.NoContent, promoted.StatusCode);
        var deactivated = await admin.PatchAsJsonAsync($"/api/v1/admin/users/{staff.Id}/activation",
            new { active = false });
        Assert.Equal(HttpStatusCode.NoContent, deactivated.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await viewer.GetAsync("/api/v1/admin/session")).StatusCode);
    }

    private static async Task VerifyBilling(HttpClient client, Guid customerId)
    {
        var quoteResult = await client.PostAsJsonAsync("/api/v1/admin/quotations", new
        {
            customerId, currency = "INR", validUntil = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(3),
            taxRate = 10, discount = 5, items = new[] { new { description = "Consulting", quantity = 2, unitPrice = 20 } }
        });
        Assert.Equal(HttpStatusCode.Created, quoteResult.StatusCode);
        var quote = (await quoteResult.Content.ReadFromJsonAsync<Quote>())!;
        Assert.Equal(38.50m, quote.Total);
        var quotePath = $"/api/v1/admin/quotations/{quote.Id}";
        foreach (var status in new[] { "Sent", "Approved" })
        {
            var result = await client.PatchAsJsonAsync(quotePath + "/status", new { status });
            Assert.Equal(HttpStatusCode.OK, result.StatusCode);
        }
        var invoice = await client.PostAsJsonAsync(quotePath + "/invoice", new { });
        Assert.Equal(HttpStatusCode.Created, invoice.StatusCode);
        var payment = new { reference = "test-payment", amount = 20, receivedOn = DateOnly.FromDateTime(DateTime.UtcNow) };
        var first = await client.PostAsJsonAsync(quotePath + "/invoice/payments", payment);
        var retry = await client.PostAsJsonAsync(quotePath + "/invoice/payments", payment);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal(20, (await retry.Content.ReadFromJsonAsync<Invoice>())!.PaidAmount);
        var overpayment = await client.PostAsJsonAsync(quotePath + "/invoice/payments",
            new { reference = "test-overpayment", amount = 20, payment.receivedOn });
        Assert.Equal(HttpStatusCode.Conflict, overpayment.StatusCode);
    }

    private static Task<HttpResponseMessage> Submit(HttpClient client, Guid key, bool consent)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/enquiries")
        {
            Content = JsonContent.Create(new
            {
                name = "Sample customer", email = "customer@example.test", description = "Build an internal portal.",
                service = "Custom development", kind = "Quotation", consent
            })
        };
        request.Headers.Add("Idempotency-Key", key.ToString());
        return client.SendAsync(request);
    }

    private static async Task SetCsrf(HttpClient client)
    {
        var csrf = await client.GetFromJsonAsync<Csrf>("/api/v1/admin/session/csrf");
        client.DefaultRequestHeaders.Remove("X-CSRF-Token");
        client.DefaultRequestHeaders.Add("X-CSRF-Token", csrf!.Token);
    }

    private sealed record Receipt(string Reference);
    private sealed record SearchResult(Row[] Items);
    private sealed record Row(Guid Id);
    private sealed record Csrf(string Token);
    private sealed record Conversion(Guid CustomerId);
    private sealed record Quote(Guid Id, decimal Total);
    private sealed record Invoice(decimal PaidAmount);
    private sealed record Overview(CurrencyValue[] Revenue);
    private sealed record CurrencyValue(string Currency, decimal Total);
    private sealed record IdentityResultDto(Guid Id);
    private sealed record StaffResultDto(string Id);
    private sealed record ProjectResult(MilestoneResult[] Milestones);
    private sealed record MilestoneResult(Guid Id, bool Completed);
}

public sealed class PostgresFactAttribute : FactAttribute
{
    public PostgresFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("MAVIO_TEST_CONNECTION")))
            Skip = "Set MAVIO_TEST_CONNECTION to an isolated PostgreSQL database.";
    }
}
