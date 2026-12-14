using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/v1")]
public sealed class CatalogController : ControllerBase
{
    [HttpGet("services")]
    public IReadOnlyList<CatalogEntry> Services() =>
    [
        new("web", "Custom web application development", "Business portals and line-of-business applications."),
        new("api", "API development and integration", "Connect systems and automate data exchange."),
        new("automation", "Business process automation", "Digitize approvals and repetitive workflows."),
        new("cloud", "Cloud services and deployment", "Set up application hosting and delivery pipelines."),
        new("database", "Database development and optimization", "Design and tune relational data stores."),
        new("support", "Application support and maintenance", "Maintain and improve existing applications."),
        new("mobile", "Mobile application development", "Build mobile tools for customers and teams."),
        new("ai", "AI-enabled business solutions", "Integrate AI into selected business processes.")
    ];

    [HttpGet("products")]
    public IReadOnlyList<ProductEntry> Products() =>
    [
        new("inventory", "MAVIO Inventory", "Inventory and stock management.", "Under development"),
        new("flow", "MAVIO Flow", "Workflow and approval automation.", "Under development"),
        new("connect", "MAVIO Connect", "CRM and customer management.", "Under development")
    ];
}

public sealed record CatalogEntry(string Id, string Name, string Description);
public sealed record ProductEntry(string Id, string Name, string Description, string Status);
