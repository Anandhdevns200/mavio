# API reference

Development exposes an OpenAPI document at `/openapi/v1.json`. Application routes use the `/api/v1` prefix and JSON enum names.

- GET `/services` and `/products` return the public catalog.
- POST `/enquiries` requires a UUID in `Idempotency-Key`. A successful submission returns a reference with HTTP 201. Identical retries return the same reference. A different request using the same key returns HTTP 409.
- GET `/admin/session/csrf` returns an antiforgery token. For admin mutations including sign-in, send the token as `X-CSRF-Token` and include the associated cookie. Request a fresh token after signing in.
- POST, GET and DELETE `/admin/session` start, inspect and end an authenticated session.
- GET `/admin/enquiries` supports `search`, `status`, `page`, `pageSize` and `oldestFirst`. GET `/admin/enquiries/{id}` returns details and history.
- PATCH `/admin/enquiries/{id}/status` updates status and an optional internal note. POST `/admin/enquiries/{id}/convert` creates the customer and marks the enquiry converted.
- GET and POST `/admin/customers`, and GET and PUT `/admin/customers/{id}`, support customer details and contact management.
- GET and POST `/admin/quotations` list and create quotes. GET `/admin/quotations/{id}` returns its money breakdown and lines. PATCH `/admin/quotations/{id}/status` changes lifecycle status.
- GET and POST `/admin/quotations/{id}/invoice` retrieve or issue the invoice. POST `/admin/quotations/{id}/invoice/payments` records a payment and returns the updated balance.
- GET and POST `/admin/projects`, and GET and PUT `/admin/projects/{id}`, manage projects. POST `/admin/projects/{id}/milestones` defines a milestone and PATCH with its milestone ID changes completion.
- GET `/admin/dashboard` returns database counts and recent enquiries.
- GET and POST `/admin/users` list or create staff accounts. PATCH `/admin/users/{id}/activation` activates or revokes access. PATCH `/admin/users/{id}/role` assigns EnquiryViewer or EnquiryOperator.

Authentication failures return 401, insufficient access returns 403, missing records return 404, and conflicts return 409. ProblemDetails includes a trace identifier for unexpected server errors.
