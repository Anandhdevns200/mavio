# Render preview deployment

The root `render.yaml` defines one free Docker web service and one free PostgreSQL database in Singapore. The Dockerfile builds the Angular and .NET projects in separate stages, then serves the Angular files and API on one HTTPS origin through Render. The Blueprint trusts the HTTPS scheme set by Render’s ingress so ASP.NET can issue secure cookies. Local development uses two separate application images in Docker Compose. [Render web services and TLS](https://render.com/docs/web-services)

1. Push the project to a private Git repository and grant Render deployment access to that repository.
2. In the Render dashboard, create a Blueprint from the repository root. Review the proposed resources and check that both plans are Free. Use a workspace without a payment method or with a spending limit that reflects the approved budget.
3. Supply `Admin__Email` and a strong `Admin__Password` in Render’s secret prompts. The app applies EF migrations and provisions the administrator on first start. After verifying sign-in, clear the bootstrap password and leave the existing administrator account in the database.
4. Check `/health/ready`, open the homepage and a deep link such as `/services`, and sign in at `/admin`. Run the browser enquiry test before sharing the URL.

Render’s free database expires after 30 days, idle services spin down, and container files are lost on restart. A restart can require signing in again. SMTP ports used by the application are unavailable on the free plan, so leave SMTP settings unset for the preview. Use test records and obtain approval for a durable database and deployment plan before accepting live enquiries. [Render free plan limits](https://render.com/docs/free)
