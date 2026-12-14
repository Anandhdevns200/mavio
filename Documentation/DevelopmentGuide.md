# Development guide

Use the README to configure a local PostgreSQL database and run the client and API. Run `dotnet tool restore` once before using the EF CLI. Keep build outputs and credentials out of source control.

For a new feature, define the business rules and relationships first. Add Domain entities for state and business behaviour. Define validated Application contracts and a service interface. Implement the repository in Infrastructure and generate a migration when the model changes. Register the service in the API composition root, add thin controller actions, and connect a standalone Angular feature through the shared API configuration. Verify new and existing routes against real PostgreSQL and run the client and server test suites.

To add a migration from the repository root:

```powershell
dotnet ef migrations add MeaningfulName --project Server/src/Mavio.Infrastructure --startup-project Server/src/Mavio.API --output-dir Migrations
dotnet ef migrations script --idempotent --project Server/src/Mavio.Infrastructure --startup-project Server/src/Mavio.API --output migration.sql
```

Inspect the SQL, test it against a fresh database and a copy at the preceding migration, and keep the model snapshot with the migration. Put database scripts under `Database/Scripts` when they serve a separate operational purpose.
