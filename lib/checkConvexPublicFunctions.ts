import { checkConvexPublicFunctions } from "./convexPublicFunctions";

const USAGE = "Usage: checkConvexPublicFunctions <VITE_CONVEX_URL>";

/**
 * CLI used by the production deploy script and for read-only production checks.
 * Exits non-zero when the frontend Convex URL does not serve the public queries.
 */
async function main(): Promise<void> {
	const frontendConvexUrl = process.argv[2];

	if (frontendConvexUrl === undefined) {
		console.error(USAGE);
		process.exit(1);
	}

	const result = await checkConvexPublicFunctions({ frontendConvexUrl });
	if (!result.ok) {
		console.error(result.error.message);
		process.exit(1);
	}

	console.log(
		`Frontend Convex URL serves the public queries: ${frontendConvexUrl}`,
	);
}

void main();
