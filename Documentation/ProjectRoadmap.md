# Implementation plan

1. Establish independent builds in `Server` and `Client/mavio-web`.
2. Define PostgreSQL relationships and migrations. Add dependency registration, structured logs and API error handling.
3. Provide public company, catalog, contact and quotation pages backed by enquiry APIs.
4. Add staff authentication, dashboard, enquiry search, history and conversion.
5. Add customer records, quotations, projects, milestones and user activation.
6. Verify independent builds and business flows. Add CI, container builds and deployment documentation.

The original website source was absent from the starting workspace. Public styling in this checkout is a new navy and teal implementation. Import the approved source to preserve its logo, animations and exact page layout. Phased extensions include configurable permission policies and durable email retries.
