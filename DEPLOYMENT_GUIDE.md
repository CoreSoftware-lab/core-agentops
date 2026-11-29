# Core AgentOps - Deployment Guide

## Immediate Fix for Marcus (Dec 13 Deploy)

### Problem
The Render service `agentops-monitor` has `sync: false` on all environment variables in `render.yaml`, but the values were never set in the Render dashboard. This causes deployment failures.

### Quick Fix (5 minutes)

1. Go to https://dashboard.render.com
2. Select the `agentops-monitor` service
3. Go to **Environment** tab
4. Add these environment variables (copy from `.env` locally):

| Key | Value | Notes |
|-----|-------|-------|
| `SUPABASE_SERVICE_ROLE_KEY` | `sb_secret_...` (from local `.env`) | Do not commit |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `sb_publishable_...` (from local `.env`) | Do not commit |
| `STRIPE_SECRET_KEY` | *(your Stripe secret key)* | Get from Stripe Dashboard |
| `STRIPE_WEBHOOK_SECRET` | *(your Stripe webhook secret)* | Get from Stripe Dashboard |

5. Click **Save Changes**
6. Trigger a new deploy (or wait for auto-deploy on push to main)

### Verify Deployment
```bash
curl https://agentops-monitor.onrender.com/api/health
# Should return: {"status":"healthy","timestamp":"...","version":"0.1.0"}
```

---

## Architecture Overview

### Render Configuration (`render.yaml`)
- **Service**: `agentops-monitor` (Node.js, Free tier)
- **Auto-deploy**: Enabled on push to `main`
- **Health check**: `/api/health`
- **Build**: `npm install && npm run build`
- **Start**: `npm start`

### Environment Variable Strategy
| Variable | Source | Sync |
|----------|--------|------|
| `NODE_ENV` | render.yaml | ✅ Auto |
| `SUPABASE_URL` | render.yaml | ✅ Auto |
| `NEXT_PUBLIC_SUPABASE_URL` | render.yaml | ✅ Auto |
| `SUPABASE_SERVICE_ROLE_KEY` | Render Dashboard | ❌ Manual (secret) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Render Dashboard | ❌ Manual (secret) |
| `STRIPE_SECRET_KEY` | Render Dashboard | ❌ Manual (secret) |
| `STRIPE_WEBHOOK_SECRET` | Render Dashboard | ❌ Manual (secret) |

**Rule**: Secrets (service role keys, Stripe keys) use `sync: false` and must be set in Render dashboard. Public config values go in `render.yaml`.

---

## CI/CD Pipeline

### Workflows
1. **CI** (`.github/workflows/ci.yml`) - Runs on every push/PR:
   - Lint (`npm run lint`)
   - Typecheck (`npm run typecheck`)
   - Unit tests (`vitest`)
   - E2E tests (`playwright`)
   - Build (`npm run build`)

2. **Deploy** (`.github/workflows/deploy.yml`) - Runs on push to `main`:
   - Triggers Render deploy via API
   - Waits for deploy to complete
   - Verifies health endpoint

### Required GitHub Secrets
Go to Repository Settings → Secrets and variables → Actions:

| Secret | Description | Source |
|--------|-------------|--------|
| `RENDER_SERVICE_ID` | Render service ID (from service URL) | Render Dashboard |
| `RENDER_API_KEY` | Render API key | Render Account Settings |
| `STAGING_URL` | Preview deployment URL (for E2E tests) | Render Preview Service |

### Getting Render Service ID
From the service URL: `https://dashboard.render.com/web/srv-XXXXXXXX` → Service ID is `srv-XXXXXXXX`

### Getting Render API Key
1. Go to https://dashboard.render.com/account/api-keys
2. Create new API key
3. Add as `RENDER_API_KEY` secret

---

## Supabase Configuration

### Project
- **URL**: https://mjwldwprrbzjtrbmedce.supabase.co
- **Region**: US East (N. Virginia)

### Required Keys (set in Render Dashboard)
1. **Service Role Key** (server-only): `sb_secret_...`
   - Used for admin operations, bypassing RLS
   - **Never expose to client**

2. **Anon Key** (public): `sb_publishable_...`
   - Used by browser clients
   - Safe to expose (`NEXT_PUBLIC_` prefix)

### Database
- Migrations in `supabase/migrations/`
- Run via Supabase CLI or dashboard

---

## Stripe Configuration

### Required Keys (set in Render Dashboard)
1. **Secret Key** (server-only): `sk_live_...` or `sk_test_...`
2. **Webhook Secret**: `whsec_...`
   - Create webhook endpoint: `https://agentops-monitor.onrender.com/api/stripe/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, etc.

---

## Local Development

```bash
# Install dependencies
npm install

# Copy example env and fill in values
cp .env.example .env

# Run dev server
npm run dev

# Run tests
npm run test
npm run e2e

# Build for production
npm run build
npm start
```

---

## Troubleshooting

### Deploy Fails with "Missing Environment Variables"
- Check Render Dashboard → Environment tab
- Ensure all `sync: false` variables are set
- Verify no typos in variable names

### Health Check Fails
- Verify `/api/health` route exists in `app/api/health/route.ts`
- Check build logs for TypeScript errors
- Ensure `npm start` works locally

### Supabase Connection Errors
- Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Render
- Check Supabase project is not paused
- Verify IP allowlist (Render IPs may need adding)

### Stripe Webhook Errors
- Verify webhook URL in Stripe Dashboard matches deployed URL
- Check `STRIPE_WEBHOOK_SECRET` matches Stripe
- View webhook delivery logs in Stripe Dashboard

---

## Next Steps (Infrastructure Roadmap)

1. **Secrets Management**: Migrate to 1Password/HashiCorp Vault
2. **Preview Deployments**: Render preview services for PRs
3. **Monitoring**: Add Datadog/Sentry for APM
4. **Alerting**: PagerDuty/Slack for downtime
5. **Cost Optimization**: Right-size instances, add CDN
6. **Security**: Dependabot, SAST, container scanning
7. **Autopilot**: Weekly infra audit routine

---

## Contacts

- **Platform Engineer**: Ravi Patel (this agent)
- **CEO**: Alex Chen
- **Engineering Lead**: Marcus (unblocked by this guide)