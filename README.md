# MAVIO Infotech

MAVIO Infotech's public website and enquiry portal use an Angular 21 client and a .NET 10 API. Build and run each project independently from the same checkout.

## Run on Windows

Install Node.js 24 LTS, the .NET 10 SDK with an updated ASP.NET Core runtime, Docker Desktop, and the EF Core CLI. Open `Server/Mavio.slnx` in Visual Studio or use the VS Code terminal from the repository root.

1. Copy `.env.example` to `.env`, set a URL-safe alphanumeric local database password, and start PostgreSQL.

   ```powershell
   Copy-Item .env.example .env
   # Set MAVIO_DB_PASSWORD in .env before starting Docker.
   docker compose up -d --wait db
   dotnet tool restore
   ```

2. Set the local database connection and administrator credentials using .NET User Secrets. Replace the three angle-bracket placeholders before running these commands.

   ```powershell
   dotnet user-secrets set 'ConnectionStrings:Mavio' 'Host=localhost;Database=mavio;Username=mavio;Password=<local-db-password>' --project Server/src/Mavio.API
   dotnet user-secrets set 'Admin:Email' '<administrator-email>' --project Server/src/Mavio.API
   dotnet user-secrets set 'Admin:Password' '<strong-local-password>' --project Server/src/Mavio.API
   dotnet ef database update --project Server/src/Mavio.Infrastructure --startup-project Server/src/Mavio.API -- --environment Development
   dotnet run --project Server/src/Mavio.API --launch-profile http -- --provision-admin
   dotnet user-secrets remove 'Admin:Password' --project Server/src/Mavio.API
   ```

3. Start the API. Its local health and OpenAPI endpoints are `http://localhost:5028/health` and `http://localhost:5028/openapi/v1.json`.

   ```powershell
   dotnet run --project Server/src/Mavio.API --launch-profile http
   ```

4. In a separate terminal, install, build, and start Angular.

   ```powershell
   Set-Location Client/mavio-web
   npm.cmd ci
   npm.cmd run build
   npm.cmd start
   ```

   Open `http://localhost:4200`. The enquiry operator and administrator sign-in is at `/admin`.

To run the full stack in local containers, set `MAVIO_DB_PASSWORD` in `.env` and run `docker compose up -d --build`. The API container applies migrations at startup. Stop the local Angular process first if it uses port 4200. The website is then at `http://localhost:4200`. Use the administrator provisioning step above against the same database.

For hosting, the [Render deployment guide](Documentation/RenderDeployment.md) covers the Blueprint and bootstrap secrets.

## Verification

Run `dotnet test Server/Mavio.slnx` from the root. Set `MAVIO_TEST_CONNECTION` to a disposable PostgreSQL database to run the persistence test, which applies migrations and writes test records. From the client directory run `npm test -- --watch=false`. The browser suite requires `npx playwright install chromium` and `npx playwright test`. Supply `MAVIO_E2E_ADMIN_EMAIL` and `MAVIO_E2E_ADMIN_PASSWORD` for the test that uses a running API and test database.

See [Development](Documentation/DevelopmentGuide.md), [Architecture](Documentation/Architecture.md), [API reference](Documentation/APIReference.md), and [Deployment](Documentation/DeploymentGuide.md).
