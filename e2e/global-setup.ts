import { execSync, spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toError } from "../lib/errors";
import { tryCatch } from "../lib/fp";

const repoRoot = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);

/** Local Convex backend port used by `convex dev`. */
const CONVEX_BACKEND_PORT = 3210;

/** How long to wait for the local backend and clear mutation. */
const BACKEND_READY_TIMEOUT_MS = 60_000;

/** Delay between backend readiness retries. */
const BACKEND_RETRY_DELAY_MS = 250;

function isPortOpen(port: number): Promise<boolean> {
	return new Promise((resolve) => {
		const socket = net.connect({ host: "127.0.0.1", port }, () => {
			socket.end();
			resolve(true);
		});
		socket.on("error", () => {
			resolve(false);
		});
	});
}

async function waitForPort(port: number, timeoutMs: number): Promise<void> {
	const startedAt = Date.now();
	while (Date.now() - startedAt < timeoutMs) {
		if (await isPortOpen(port)) return;
		await new Promise((resolve) => {
			setTimeout(resolve, BACKEND_RETRY_DELAY_MS);
		});
	}
	throw new Error(`Timed out waiting for Convex on port ${port}`);
}

function startConvexDev(): void {
	const child = spawn(
		"pnpm",
		["exec", "convex", "dev", "--typecheck", "disable"],
		{
			cwd: repoRoot,
			detached: true,
			stdio: "ignore",
		},
	);
	child.unref();
}

function clearDevDeployment(): void {
	execSync("pnpm seed:clear-all", {
		stdio: "inherit",
		cwd: repoRoot,
	});
}

async function wipeWhenBackendReady(): Promise<void> {
	const startedAt = Date.now();
	let lastError: Error | undefined;
	while (Date.now() - startedAt < BACKEND_READY_TIMEOUT_MS) {
		const result = tryCatch(() => {
			clearDevDeployment();
			return true;
		}, toError);
		if (result.ok) return;
		lastError = result.error;
		await new Promise((resolve) => {
			setTimeout(resolve, BACKEND_RETRY_DELAY_MS);
		});
	}
	throw lastError ?? new Error("Failed to wipe the Convex dev deployment");
}

/**
 * Ensure the local Convex backend is running, then wipe the dev deployment.
 * Playwright starts Vite separately; this setup owns Convex so the wipe can
 * run against a live backend.
 */
export default async function globalSetup() {
	if (!(await isPortOpen(CONVEX_BACKEND_PORT))) {
		startConvexDev();
		await waitForPort(CONVEX_BACKEND_PORT, BACKEND_READY_TIMEOUT_MS);
	}

	await wipeWhenBackendReady();
}
