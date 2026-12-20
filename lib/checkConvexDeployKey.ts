import { checkConvexDeployKey } from "./convexDeployTarget";

const USAGE = "Usage: checkConvexDeployKey <VITE_CONVEX_URL>";

/**
 * CLI used by the production deploy script.
 * Exits non-zero when `CONVEX_DEPLOY_KEY` cannot deploy to the frontend Convex URL.
 */
function main(): void {
	const frontendConvexUrl = process.argv[2];
	const deployKey = process.env.CONVEX_DEPLOY_KEY;

	if (frontendConvexUrl === undefined) {
		console.error(USAGE);
		process.exit(1);
	}

	if (deployKey === undefined) {
		console.error("CONVEX_DEPLOY_KEY is missing.");
		process.exit(1);
	}

	const result = checkConvexDeployKey({
		deployKey,
		frontendConvexUrl,
	});

	if (!result.ok) {
		console.error(result.error.message);
		process.exit(1);
	}

	console.log("CONVEX_DEPLOY_KEY matches the frontend Convex deployment.");
}

main();
