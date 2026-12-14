# Database design

```mermaid
erDiagram
    ENQUIRY ||--o{ ENQUIRY_HISTORY : records
    CUSTOMER o|--o| ENQUIRY : originates_from
    CUSTOMER ||--o{ QUOTATION : receives
    QUOTATION ||--|{ QUOTATION_ITEM : contains
    CUSTOMER ||--o{ PROJECT : commissions
    PROJECT ||--o{ PROJECT_MILESTONE : tracks
    QUOTATION ||--o| INVOICE : billed_as
    CUSTOMER ||--o{ INVOICE : billed_to
    INVOICE ||--o{ PAYMENT : receives
    ENQUIRY ||--o{ EMAIL_NOTIFICATION_LOG : attempts
    IDENTITY_USER ||--o{ IDENTITY_USER_ROLE : assigned
    IDENTITY_ROLE ||--o{ IDENTITY_USER_ROLE : grants
```

Enquiries use a UUID submission key with a unique constraint to handle retries. An independent public reference identifies the request in communication. Updates store an actor, timestamp and note in the history, with optimistic concurrency to prevent lost edits. Customer conversion and its history update share one database transaction. Quotations store line prices and totals as decimal values so later catalog changes cannot rewrite historical amounts.

An invoice records the quotation's approved total. A unique invoice and payment reference constraint prevents duplicate financial entries. Payment insertion and the paid balance update share one transaction guarded by the invoice's row version.

Audit logs store the resource type and ID, action, actor and correlation ID with the business transaction. Email logs record each attempted recipient category and its delivery result.
