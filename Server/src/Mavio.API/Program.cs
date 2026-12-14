using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Mavio.Application;
using Mavio.Infrastructure;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Serilog;
using Serilog.Events;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSerilog((_, configuration) => configuration
    .MinimumLevel.Override("Microsoft.AspNetCore", LogEventLevel.Warning)
    .MinimumLevel.Override("Microsoft.EntityFrameworkCore", LogEventLevel.Warning)
    .WriteTo.Console().Enrich.FromLogContext());
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails(options =>
    options.CustomizeProblemDetails = context =>
        context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier);
builder.Services.AddHealthChecks();
var dataProtection = builder.Services.AddDataProtection().SetApplicationName("Mavio");
if (builder.Configuration["Mavio:DataProtectionDirectory"] is { Length: > 0 } keyDirectory)
    dataProtection.PersistKeysToFileSystem(new DirectoryInfo(keyDirectory));
builder.Services.AddControllersWithViews().AddJsonOptions(options =>
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-Token";
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
});
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<IAuditContext, RequestAuditContext>();
builder.Services.AddScoped<AuditTracking>();
builder.Services.AddDbContext<MavioDbContext>((services, options) =>
    options.UseNpgsql(GetConnectionString(builder.Configuration))
        .AddInterceptors(services.GetRequiredService<AuditTracking>()));
builder.Services.AddIdentity<IdentityUser, IdentityRole>(options =>
{
    options.User.RequireUniqueEmail = true;
    options.Password.RequiredLength = 12;
}).AddEntityFrameworkStores<MavioDbContext>();
builder.Services.Configure<SecurityStampValidatorOptions>(options => options.ValidationInterval = TimeSpan.Zero);
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "Mavio.Admin";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromHours(4);
    options.Events.OnRedirectToLogin = context => WriteStatus(context.HttpContext, 401);
    options.Events.OnRedirectToAccessDenied = context => WriteStatus(context.HttpContext, 403);
});
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("public-write", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = builder.Configuration.GetValue("Mavio:WriteRateLimit", 12),
            Window = TimeSpan.FromMinutes(1)
        }));
});
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<IEnquiryRepository, EnquiryRepository>();
builder.Services.AddScoped<IEnquiryService, EnquiryService>();
builder.Services.AddScoped<IEnquiryNotification, EnquiryNotification>();
builder.Services.AddScoped<IOperationsRepository, OperationsRepository>();
builder.Services.AddScoped<IOperationsService, OperationsService>();
builder.Services.AddScoped<IBillingRepository, BillingRepository>();
builder.Services.AddScoped<IBillingService, BillingService>();
builder.Services.AddScoped<IStaffAccounts, StaffAccounts>();
builder.Services.Configure<SmtpSettings>(builder.Configuration.GetSection("Smtp"));

var app = builder.Build();
if (app.Configuration.GetValue<bool>("Mavio:TrustEdgeProto"))
{
    // Enable on services reachable only through an ingress that sets X-Forwarded-Proto.
    var forwarded = new ForwardedHeadersOptions { ForwardedHeaders = ForwardedHeaders.XForwardedProto };
    forwarded.KnownIPNetworks.Clear();
    forwarded.KnownProxies.Clear();
    app.UseForwardedHeaders(forwarded);
}
if (!app.Environment.IsDevelopment() && !app.Configuration.GetValue<bool>("Mavio:EdgeTerminatesTls"))
{
    app.UseHsts();
    app.UseHttpsRedirection();
}
app.UseExceptionHandler(new ExceptionHandlerOptions
{
    StatusCodeSelector = exception => exception is EnquiryConflict ? 409 : 500,
    ExceptionHandler = async context =>
    {
        var exception = context.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>()?.Error;
        await Results.Problem(statusCode: context.Response.StatusCode,
            detail: (exception as EnquiryConflict)?.Message,
            extensions: new Dictionary<string, object?> { ["traceId"] = context.TraceIdentifier })
            .ExecuteAsync(context);
    }
});
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["X-Correlation-ID"] = context.TraceIdentifier;
    if (context.Request.Path.StartsWithSegments("/api/v1/admin"))
        context.Response.Headers.CacheControl = "no-store";
    await next(context);
});
app.UseSerilogRequestLogging(options => options.EnrichDiagnosticContext = (diagnostics, context) =>
    diagnostics.Set("CorrelationId", context.TraceIdentifier));
app.UseStatusCodePages();
var serveWebClient = app.Configuration.GetValue<bool>("Mavio:ServeWebClient");
if (serveWebClient)
    app.UseStaticFiles();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapHealthChecks("/health");
app.MapGet("/health/ready", async (MavioDbContext db, CancellationToken ct) =>
    await db.Database.CanConnectAsync(ct) ? Results.Ok() : Results.StatusCode(503));
app.MapControllers();
if (serveWebClient)
{
    var index = Path.Combine(app.Environment.WebRootPath, "index.html");
    if (!File.Exists(index))
        throw new InvalidOperationException("The Angular build is missing from the web root.");
    app.MapFallback((HttpContext context) =>
    {
        if (context.Request.Path.StartsWithSegments("/api") ||
            context.Request.Path.StartsWithSegments("/health") ||
            !(HttpMethods.IsGet(context.Request.Method) || HttpMethods.IsHead(context.Request.Method)))
            return Results.NotFound();
        context.Response.Headers.CacheControl = "no-cache";
        return Results.File(index, "text/html; charset=utf-8");
    });
}
if (app.Environment.IsDevelopment())
    app.MapOpenApi();

var provisionOnce = args.Contains("--provision-admin", StringComparer.Ordinal);
var migrateOnStartup = app.Configuration.GetValue<bool>("Mavio:MigrateOnStartup");
var provisionOnStartup = app.Configuration.GetValue<bool>("Mavio:ProvisionAdminOnStartup");
if (provisionOnce || migrateOnStartup || provisionOnStartup)
{
    await using var scope = app.Services.CreateAsyncScope();
    if (migrateOnStartup)
        await scope.ServiceProvider.GetRequiredService<MavioDbContext>().Database.MigrateAsync();
    if (provisionOnce || (provisionOnStartup && !string.IsNullOrWhiteSpace(app.Configuration["Admin:Email"])))
        await AdminProvisioning.RunAsync(scope.ServiceProvider, app.Configuration);
}
if (provisionOnce)
    return;
await app.RunAsync();

static string? GetConnectionString(IConfiguration config)
{
    var existing = config.GetConnectionString("Mavio");
    if (!string.IsNullOrWhiteSpace(existing) || config["MavioDatabase:Host"] is not { Length: > 0 } host)
        return existing;
    return new NpgsqlConnectionStringBuilder
    {
        Host = host,
        Database = config["MavioDatabase:Name"] ?? throw new InvalidOperationException("Set the database name."),
        Username = config["MavioDatabase:User"] ?? throw new InvalidOperationException("Set the database user."),
        Password = config["MavioDatabase:Password"] ?? throw new InvalidOperationException("Set the database password.")
    }.ConnectionString;
}

static Task WriteStatus(HttpContext context, int status)
{
    context.Response.StatusCode = status;
    return Task.CompletedTask;
}

public partial class Program;
