# FreelancerOS Local Setup

This guide ensures Supabase + Next.js boot correctly and avoids common errors.

## Prerequisites
- Node.js 20+
- Docker Desktop (running, Linux containers)
- Supabase CLI (Scoop install in this environment)

## Local Environment
Create `.env.local` with local Supabase values (for local dev):

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<local publishable key from `supabase start`>
NEXT_PUBLIC_RAZORPAY_KEY_ID=<your Razorpay test key>
NEXT_PUBLIC_APP_ENV=development
```

## Start Supabase
Use the Scoop-installed CLI path (since `supabase` is not on PATH):

```
& "C:\Users\KAILOSH K\scoop\apps\supabase\current\supabase.exe" start
```

Apply schema:
```
& "C:\Users\KAILOSH K\scoop\apps\supabase\current\supabase.exe" db reset
```

Start Edge Functions (long-running):
```
& "C:\Users\KAILOSH K\scoop\apps\supabase\current\supabase.exe" functions serve
```

## Start Next.js
```
npm install
npm run dev
```

App should be on `http://localhost:3000`.
If port 3000 is busy, Next.js will use `http://localhost:3001`.

## Auth Email (Login & Signup)
- Signup uses email confirmation.
- Login uses email magic link confirmation.
- For local dev, Supabase Mailpit UI is available at `http://127.0.0.1:54324`.
- In production, configure Auth > SMTP in Supabase and verify sender domains.

## Razorpay (Test)
Set Razorpay keys as Supabase secrets for Edge Functions:
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

Local test flow:
1. Buy credits in Billing.
2. Complete Razorpay test checkout.
3. Credits should refresh on success.

## Common Errors & Fixes
- **Next dev lock file**: if `Unable to acquire lock`, stop other `node` processes:
  ```
  Get-Process node | Stop-Process -Force
  ```
- **Port 3000 in use**: stop existing node or use the port it reports.
- **Supabase CLI not on PATH**: use full path above.
- **Supabase start stuck**: ensure Docker Desktop is running.
- **Invalid Refresh Token**: clear local storage, or sign out in app.
- **Functions serve timeout**: expected, it’s a long-running server.

## Production Checklist (short)
### Deployment Instructions
1. **Environment Variables**
   - Set in your hosting provider (Vercel/Netlify/etc):
     - `NEXT_PUBLIC_SUPABASE_URL` (prod)
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (prod publishable)
     - `NEXT_PUBLIC_RAZORPAY_KEY_ID` (prod or test)
     - `NEXT_PUBLIC_APP_ENV=production`
2. **Supabase (Production)**
   - Apply migrations from `supabase/migrations`.
   - Configure Auth > SMTP so login/sign‑in emails deliver.
   - Add Redirect URLs:
     - `https://your-domain.com/auth/callback`
3. **Edge Functions Secrets**
   - Set via Supabase CLI or dashboard:
     - `RAZORPAY_KEY_ID`
     - `RAZORPAY_KEY_SECRET`
     - `RAZORPAY_WEBHOOK_SECRET`
     - `RESEND_API_KEY`
     - `ALLOWED_ORIGINS=https://your-domain.com`
4. **Webhook**
   - Configure Razorpay webhook to point to:
     - `https://<your-supabase-project>.functions.supabase.co/razorpay_webhook`
5. **Email Deliverability**
   - Verify sender domain in Resend.
   - Use a sender email that matches your domain.
6. **Deploy Frontend**
   - `npm run build`
   - Deploy with SSR enabled.
7. **Post‑Deploy Sanity**
   - Signup email arrives.
   - Login email arrives and creates a session.
   - Add client works.
   - Razorpay test payment adds credits.
   - Follow‑up function sends and logs emails.
