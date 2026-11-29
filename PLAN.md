# AgentOps Monitor — Build Plan to Ship

## Phase 1 (done): Scaffold
- Next.js 15 + TS + Tailwind + shadcn, Supabase, Stripe, Vercel config, auth, dashboard pages, ingest, SDKs.

## Phase 2 (in progress): Production hardening
- API key hashing/verification ✓
- Rate limiting (100 req/min/project) — pending
- gzip ingest support — pending (raw body read done)
- Cost calc engine — pending
- Tests (unit + integration + load) — pending

## Phase 3: Ship
- Create Supabase/Vercel/Stripe accounts (needs human)
- Push repo to GitHub (needs gh auth)
- Deploy to Vercel, set env vars
- Onboard 5 design partners
- Launch

## Blockers needing human
1. gh auth (push repo)
2. Account provisioning + secrets (Supabase, Vercel, Stripe)
3. Design-partner recruitment (Maya)
