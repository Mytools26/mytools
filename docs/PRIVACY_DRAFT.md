# ToolSync Privacy Policy — DRAFT, not published

> Draft for review only. Fill in the operator details and get legal review
> (especially GDPR/DSGVO for Germany) before publishing or linking this in
> the app or store listings.

Operator: [NAME / COMPANY, ADDRESS, EMAIL — to fill in]
Last updated: [DATE]

## What data ToolSync processes

- Account data: email address and login credentials (handled by Supabase
  Auth; passwords are never visible to us in plain text).
- Company data: company name, members and their roles (manager/worker).
- Inventory data: tool names, quantities, locations, status, notes, and
  the worker name a tool is assigned to.
- History data: movements of tools (add, assign, return, delete) with
  timestamps.
- Camera images: only when you use the AI scanner. The photo is sent to
  our Supabase Edge Function and forwarded to Anthropic to identify the
  tool. Images are not stored by ToolSync after identification.
  [VERIFY Anthropic retention terms before publishing.]

## Why

To provide the tool-tracking service: showing each company only its own
inventory, assignments and history.

## Processors

- Supabase (database, auth, Edge Functions) — [REGION: eu-central-2 Zurich
  at time of writing; verify].
- Anthropic (AI image identification, only when the scanner is used).

## Retention and deletion

Data is kept while the company account exists. Proposal to confirm in
legal review: customers can export inventory/history from the app at
any time; on account deletion (request by the company owner via the
support email) company data is deleted within 30 days, except records
the operator must keep by law (e.g. invoices); database backups rotate
within the backup window of the hosting plan and are not restored for
individual deletions. History is kept for the life of the company
account unless the customer requests deletion.

## Your rights

Access, correction, deletion, export and objection under GDPR.
Contact: [SUPPORT EMAIL on own domain — to fill in]. You may also complain to your supervisory authority.

## Security

Row Level Security scopes data by company; secrets (AI provider key,
service role key) live only server-side, never in the mobile app.
