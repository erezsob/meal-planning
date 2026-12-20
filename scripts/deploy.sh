#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ "${SKIP_PREDEPLOY_CHECKS:-}" != "1" ]]; then
	echo "==> Running pre-deploy checks..."
	pnpm check:full
fi

if [[ ! -f .env.production ]]; then
	echo "ERROR: .env.production is missing (needs VITE_CONVEX_URL for the prod build)."
	exit 1
fi

frontend_convex_url="$(
	grep -E '^VITE_CONVEX_URL=' .env.production | tail -n 1 | cut -d '=' -f 2- | tr -d '"' | tr -d "'"
)"

if [[ -z "${frontend_convex_url}" ]]; then
	echo "ERROR: .env.production is missing VITE_CONVEX_URL."
	exit 1
fi

if [[ -n "${CONVEX_DEPLOY_KEY+x}" ]]; then
	echo "==> Checking CONVEX_DEPLOY_KEY matches VITE_CONVEX_URL..."
	if ! pnpm check:convex-deploy-key "$frontend_convex_url"; then
		echo "ERROR: CONVEX_DEPLOY_KEY cannot deploy to the frontend Convex URL."
		exit 1
	fi
fi

echo "==> Building frontend..."
pnpm build

echo "==> Deploying Convex..."
convex_log="$(mktemp)"
trap 'rm -f "$convex_log"' EXIT

if ! pnpm exec convex deploy --yes 2>&1 | tee "$convex_log"; then
	echo "ERROR: Convex deploy failed."
	exit 1
fi

echo "==> Checking Convex deploy target matches VITE_CONVEX_URL..."
if ! pnpm check:convex-deploy-url "$convex_log" "$frontend_convex_url"; then
	echo "ERROR: Convex deploy target does not match the frontend Convex URL."
	exit 1
fi

echo "==> Checking the frontend Convex URL serves the public queries..."
if ! pnpm check:convex-public-functions "$frontend_convex_url"; then
	echo "ERROR: Frontend Convex URL did not serve the public queries."
	exit 1
fi

echo "==> Deploying Cloudflare Workers..."
if ! pnpm run deploy; then
	echo "ERROR: Cloudflare deploy failed."
	exit 1
fi

echo "==> Deploy complete."
echo "    Frontend: https://plan.sick-meals.workers.dev"
echo "    Convex:   ${frontend_convex_url}"
