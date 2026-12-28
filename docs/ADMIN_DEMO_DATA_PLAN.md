# ToolSync admin & demo data plan

No Supabase data was deleted or changed for this plan. Cleanup of
existing rows needs Denis's explicit approval per item.

## Companies to keep separate
1. **ToolSync Demo** (exists): manager + worker test accounts, 29
   inventory rows. Internal testing only; never show to customers as-is.
2. **Screenshot/review company** (to create): fictional firm, clean
   data for store screenshots and Apple/Google review login.
3. **Pilot customer companies**: real data; support access only with
   customer permission, documented.

## Admin operations (manual until an admin panel exists)
- Add/remove member, fix role: Supabase dashboard/SQL, owner/manager
  rules enforced by RLS; service-role actions logged in a simple
  ops note (who/when/why).
- Plan/trial changes: manual until Stripe webhooks exist.
- Data export for a customer: in-app cloud export first; dashboard
  export only on request.
- Account/company deletion: verify requester is company owner, export
  offer first, then delete company rows + auth users, confirm by email.
  Define retention of backups/history in privacy text before launch.
- Scanner abuse/cost: watch Anthropic usage; per-company quota before
  public launch.

## Demo reset procedure (when Denis approves)
1. Export ToolSync Demo inventory/history (backup before any cleanup).
2. Decide keep-vs-clear for the 29 rows and 7 orphan warehouse rows
   (belong to another user_id; company_id migration would be needed to
   make them company data).
3. Seed realistic demo set: 12 tools, 3 workers, mixed statuses,
   one broken/missing item for the dashboard story.
4. Run demo script (`docs/DEMO_SCRIPT_EL_DE.md`) end to end.
