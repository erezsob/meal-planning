# Production Deployment

## URLs

| Service  | URL                                 |
| -------- | ----------------------------------- |
| Frontend | https://plan.sick-meals.workers.dev |
| Convex   | See `.env.production` for URL       |

## Architecture

```
Browser → Cloudflare Access (auth) → Cloudflare Workers (frontend) → Convex (backend)
```

## Environments

| Environment | Convex Deployment                | Frontend                    |
| ----------- | -------------------------------- | --------------------------- |
| Development | `CONVEX_DEPLOYMENT` in .env      | localhost:3213              |
| Production  | `CONVEX_DEPLOYMENT_PROD` in .env | plan.sick-meals.workers.dev |

## Deploy to production

Use the combined deploy script to push backend and frontend together:

```bash
pnpm deploy:prod
```

This runs, in order:

1. **Pre-deploy checks** — Vite+ check, TypeScript, Knip (`pnpm check:full`)
2. **Frontend build** — `pnpm build` (loads `.env.production`)
3. **Convex deploy** — `convex deploy --yes` pushes schema and server functions (skips the prod confirmation prompt)
4. **Deploy target check** — fails unless the Convex CLI deployed to the same URL as `VITE_CONVEX_URL`
5. **Frontend deploy** — `wrangler deploy` publishes the Workers frontend

The frontend is published only after Convex lands on the URL the build uses. A mismatched `CONVEX_DEPLOY_KEY` fails the deploy instead of shipping a client that calls functions the production backend does not have.

### Continuous deployment (GitHub Actions)

On every push to `main`, the CI workflow runs checks and tests, then deploys to production when the push includes changes outside docs and tests only (see `changes` job in `.github/workflows/ci.yml`).

Configure these **repository secrets** (and optional `production` environment):

| Secret | Purpose |
| ------ | ------- |
| `VITE_CONVEX_URL` | Prod Convex URL written to `.env.production` for the Vite build |
| `CONVEX_DEPLOY_KEY` | Production deploy key for that same Convex deployment. A development or preview key deploys functions to the wrong backend. Create it on the production deployment in the Convex dashboard with the `deployment:deploy` permission. |
| `CLOUDFLARE_API_TOKEN` | `wrangler deploy` |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account for Workers |

CI sets `SKIP_PREDEPLOY_CHECKS=1` because Biome, TypeScript, Knip, and tests already ran in the same workflow.

### Prerequisites (local deploy)

- Logged into Convex CLI (`pnpm exec convex login`)
- Logged into Cloudflare (`pnpm exec wrangler login`)
- `.env.production` with prod `VITE_CONVEX_URL` (see below)

### Deploy frontend or backend only

```bash
# Cloudflare Workers only (assumes dist/ already built)
pnpm deploy

# Convex only
pnpm exec convex deploy
```

## Backend (Convex)

```bash
# Push schema/functions to prod
pnpm exec convex deploy

# Wipe plan sections and restore the empty home plan (dev deployments)
pnpm seed:clear-all

# Open prod dashboard
pnpm exec convex dashboard --prod
```

## Frontend (Cloudflare Workers)

```bash
# Build and deploy
pnpm build && pnpm deploy
```

## Environment Files (gitignored)

Create these files locally:

**`.env.local`** (for local dev):

```
CONVEX_DEPLOYMENT=dev:<your-dev-deployment>
VITE_CONVEX_URL=https://<your-dev-deployment>.convex.cloud
```

**`.env.production`** (for prod builds):

```
VITE_CONVEX_URL=https://<your-prod-deployment>.convex.cloud
```

Vite automatically loads `.env.production` during `pnpm build`.

## Access Control

Auth is handled via Cloudflare Zero Trust Access:

- Dashboard: https://one.dash.cloudflare.com/
- Path: Access → Applications
- Domain: plan.sick-meals.workers.dev
- Policy: Email allowlist

## Worker Management

```bash
# Verify Cloudflare auth
pnpm exec wrangler whoami

# Delete unused workers
pnpm exec wrangler delete <worker-name>
```
