# Deployment guide

Use separate Development, UAT and Production databases, secrets, data protection keys and hostnames. Use the Development runtime environment for local work, `UAT` for acceptance, and `Production` for live traffic. UAT and Production disable development OpenAPI and require secure cookies.

## Azure

1. Build and tag both container images with the same release version. Push to your approved registry.
2. Run the API with internal ingress and the client proxy with public HTTPS ingress. Set `MAVIO_API_UPSTREAM` on the client to the API's internal origin. When Azure terminates TLS and the API is only reachable through private ingress, set `Mavio__EdgeTerminatesTls=true`. Set HSTS on the public ingress. [Azure Container Apps ingress](https://learn.microsoft.com/en-us/azure/container-apps/ingress-how-to)
3. Set `ConnectionStrings__Mavio` using a Key Vault secret reference and connect to PostgreSQL over validated TLS. Use a limited runtime database user and a separate migrator. Configure SMTP settings and credentials through the same secret mechanism. Mount a protected, durable key directory on every replica that shares the same cookie origin. [Azure Container Apps secrets](https://learn.microsoft.com/en-us/azure/container-apps/manage-secrets)
4. Take a backup and apply the reviewed idempotent migration SQL with the migration principal before routing traffic. Provision the administrator once with the documented command and remove the provisioning password from runtime settings.
5. Smoke-test readiness, public browsing, enquiry submission, login, authorization and admin writes in UAT before promoting the images. Verify rate limits at the public edge using trusted client address information.

## Backup and rollback

Take encrypted custom-format backups via `pg_dump -Fc` and keep them in approved private storage. Verify backups by running `pg_restore --exit-on-error --no-owner` into a new isolated database with the same PostgreSQL major version and running the integration checks. Record the release, schema version and timestamps. For Azure-managed PostgreSQL, rehearse point-in-time restore to a separate instance.

For an application rollback, direct traffic to the previous known-good images after confirming their compatibility with the applied schema. For an incompatible schema rollback, restore to a separate database and verify integrity before switching the connection. Preserve any writes made after the backup for reconciliation. A migration down script can destroy records and requires review before use.
