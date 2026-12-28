# ToolSync trial & pricing plan (proposal, not implemented)

Status: planning only. No Stripe, no paywall, no trial enforcement in the
app yet. Prices need Denis's decision and a check of his tax/VAT status
before anything is sold.

## Recommended first offer

Sell to small technical companies (electrical, HVAC, construction,
workshops) in Germany first. The value is simple: know who has which
tool, stop losing tools, PDF proof per worker.

| Plan | Price proposal | For | Limits proposal |
|---|---:|---|---|
| Trial | €0 for 14 days | First test with real tools | 1 company, 5 workers, 100 tool lines, scanner off or 20 scans |
| Starter | €19/month | Solo / very small team | 1 manager, 5 workers, 200 tool lines, history, PDF |
| Pro | €49/month | Small company | 3 managers, 25 workers, 2,000 tool lines, worker invites, scanner quota |
| Business | €99/month | Bigger team / multiple sites | 10 managers, 100 workers, higher scanner quota, priority support |

Annual option later: 2 months free (pay 10, get 12). Do not start with
lifetime deals; support and scanner costs continue every month.

## Trial rules

- 14 days, no card required for the first pilot customers.
- Trial starts when the company is created, not at app install.
- After trial: read-only mode (see inventory/history/PDF), no new
  assignments/invites/scans until paid. Never delete customer data just
  because a trial ended.
- Pilot offer for first 3–5 friendly companies: free setup help +
  feedback call, then Starter/Pro if it saves them time.

## Billing route (in order)

1. **Pilot stage:** Stripe Payment Links / invoices manually. Fastest,
   no app-store billing complexity for B2B web sales. Confirm tax,
   invoice, cancellation and refund wording before first payment.
2. **Self-serve stage:** Stripe Checkout + customer portal on a simple
   web page; Supabase table `companies.plan`, `trial_ends_at`,
   `stripe_customer_id`, `subscription_status`; webhook updates status.
3. **Store stage:** only if Apple/Google require in-app purchase for the
   way it is sold. B2B companion-app rules are nuanced — check current
   store policy before building IAP/RevenueCat.

## Scanner cost guardrails

- AI scan is a Pro feature with a monthly quota (proposal: Starter 0,
  Pro 300 scans/month, Business 1,500/month, then pause or top-up).
- Server-side per-company rate limit + usage log before public launch.
- The Anthropic key stays a Supabase secret; never in app/chat/git.

## Decisions Denis must make

1. Prices: €19/€49/€99 or different?
2. Trial: 14 days no-card, or 30 days for pilot companies?
3. First customers: friendly pilot companies first, or public launch?
4. Billing name/tax: sole proprietorship details, Kleinunternehmer/VAT
   wording on invoices (accountant/tax check before first sale).
5. Scanner included in Pro, or paid add-on?
