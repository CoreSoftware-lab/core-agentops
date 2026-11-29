# AgentOps Monitor — Build Plan to Ship

## Phase 1 (done): Scaffold
- Next.js 15 + TS + Tailwind + shadcn, Supabase, Vercel config, auth, dashboard pages, ingest, SDKs.
- Stripe: **DEFERRED until Dec 14** (post-launch). Manual invoicing until 3 paid conversions.

## Phase 2 (in progress): Production hardening
- API key hashing/verification ✓
- Rate limiting (100 req/min/project) — pending
- gzip ingest support — pending (raw body read done)
- Cost calc engine — pending
- Tests (unit + integration + load) — pending

## Phase 3: Ship (Dec 13)
- Create Supabase/Vercel accounts (needs human)
- Push repo to GitHub (needs gh auth)
- Deploy to Vercel, set env vars (NO Stripe keys)
- Onboard 5 design partners
- Launch **without billing**

## Phase 4 (Dec 14+): Billing Activation
- Add Stripe keys, webhook, billing logic
- Migrate manual invoices → Stripe

## Blockers needing human
1. gh auth (push repo)
2. Account provisioning + secrets (Supabase, Vercel only — Stripe deferred)
3. Design-partner recruitment (Maya)