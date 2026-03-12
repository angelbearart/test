# FreelancerOS Project Guide (MVP)

This document explains what each major file/folder does and how to safely edit it.  
Use this to brief another AI model for maintenance, setup, and deployment.

## High‑Level Architecture
- **Next.js App Router** for frontend + auth callback routes.
- **Supabase** for auth, DB, Edge Functions.
- **Razorpay** for credit top‑ups (test/live).
- **Resend** for follow‑up emails.

## Folder Map
- `app/` — Next.js routes/pages (App Router).
- `components/` — UI components.
- `lib/` — helpers (Supabase client, Razorpay loader, etc).
- `supabase/` — schema, migrations, Edge Functions.
- `scripts/` — SQL helpers (cron).
- `public/` — static assets.
- `setup.md` — local + deployment setup.

## Key Files and What They Do

### Auth & Session
- `app/auth/page.tsx`
  - Signup: email + password with confirmation.
  - Login: **email magic link** (confirm sign‑in email).
  - Clears invalid refresh tokens to prevent errors.
- `app/auth/callback/route.ts`
  - Exchanges the auth code for a session and redirects to `/dashboard`.
- `app/auth/confirm/route.ts`
  - Handles signup confirmation via token hash.
- `middleware.ts`
  - Refreshes auth cookies for SSR and route handlers.

### Supabase Client Helpers
- `lib/supabase.ts`
  - Browser client (uses `NEXT_PUBLIC_SUPABASE_*`).
- `lib/supabase-server.ts`
  - Server component client (read‑only cookies).
  - Route handler client (read + set cookies).

### Dashboard & Clients
- `app/dashboard/page.tsx`
  - Shows pending count, paid count, pending amount, next reminder date, credits, recent follow‑ups.
- `app/clients/page.tsx`
  - Lists clients + mark paid.
- `app/clients/new/page.tsx`
  - Adds a client via RPC. **Credits are consumed on first reminder, not on create.**

### Billing / Credits
- `app/billing/BillingClient.tsx`
  - Creates Razorpay order (Edge Function).
  - Verifies payment and refreshes credits.

### Notifications
- `components/notifications/NotificationBell.tsx`
  - Pulls from `email_logs`.  
  - Only shows email sent events (trust transparency).

### Supabase DB & Functions
- `supabase/migrations/0001_init.sql`
  - DB schema (profiles, credits, clients, logs, rate limits).
  - RPCs:
    - `create_client_and_deduct_credit` (creates client only).
    - `consume_credit_for_client` (deducts credit at first reminder).
    - `dev_add_credits` (adds credits after payment).
- `supabase/functions/create-razorpay-order/index.ts`
  - Creates Razorpay order with notes (user_id, credits).
- `supabase/functions/verify-razorpay-payment/index.ts`
  - Verifies signature and credits user (idempotent).
- `supabase/functions/razorpay_webhook/index.ts`
  - Webhook for captured payments; idempotent credit grant.
- `supabase/functions/send-followups/index.ts`
  - Sends follow‑ups with rules:
    - 1 email / client / 5 days
    - max 20/day/user
    - no auto escalation past polite unless approved
    - uses freelancer sender email/domain
    - includes payment link line

## Editing Safely (MVP)

### Add or change fields
1. Update `supabase/migrations/0001_init.sql`.
2. `supabase db reset` locally.
3. Update client queries in `app/*`.

### Change follow‑up logic
Edit:
- `supabase/functions/send-followups/index.ts`

Keep **non‑negotiables**:
- Never auto‑escalate beyond polite.
- Rate limits (1/5 days, 20/day).
- Respect pause + reminders_enabled flags.

### Change credit logic
Edit:
- `consume_credit_for_client` (credits on first reminder).
- `dev_add_credits` (Razorpay success adds credits).

### Change auth email behavior
Edit:
- `app/auth/page.tsx` (login uses magic link).
Supabase Auth settings:
- SMTP configured for real emails.
- Redirect URL: `/auth/callback`.

## Common Fixes
- **Port 3000 busy**: Next.js uses 3001. Open that URL.
- **Invalid Refresh Token**: login page now clears stale tokens.
- **Edge Functions not running**: start `supabase functions serve`.
- **Emails not delivered**: configure SMTP or Resend key.

## Deployment Summary
See `setup.md` for full deployment checklist.

