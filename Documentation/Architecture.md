# Architecture

```mermaid
flowchart LR
    Browser[Angular client] --> Edge[Same-origin proxy]
    Edge --> API[ASP.NET Core API]
    API --> Application
    API --> Infrastructure
    Infrastructure --> Application
    Application --> Domain
    Infrastructure --> DB[(PostgreSQL)]
    Infrastructure --> SMTP[SMTP relay]
```

The API composes the application, infrastructure, ASP.NET Core Identity and authorization. Application services accept request contracts, apply business rules and return DTOs. The Domain project contains enquiry status and financial calculations. Infrastructure handles PostgreSQL, EF Core concurrency and the email relay. Identity-backed users and their roles are managed through the framework's account store.

The public catalog is maintained in source control. PostgreSQL stores enquiries, history, customers, quotations, quotation lines, projects and milestones. Customer conversion and its enquiry history use one EF Core save. Quotations retain the values recorded when they were created. The dashboard groups approved quotation value by currency.

Angular lazy-loads the public and administration screens. A development proxy and the client container route relative API calls, so the authenticated browser session uses one origin.
