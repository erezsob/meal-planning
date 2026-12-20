import { readFileSync } from "node:fs";
import { checkConvexDeployTarget } from "./convexDeployTarget";

const USAGE =
	"Usage: checkConvexDeployTarget <convex-deploy-log> <VITE_CONVEX_URL>";

/**
 * CLI used by the production deploy script.
 * Exits non-zero when the Convex deploy target differs from the frontend URL.
 */
function main(): void {
	const logPath = process.argv[2];
	const frontendConvexUrl = process.argv[3];

	if (logPath === undefined || frontendConvexUrl === undefined) {
		console.error(USAGE);
		process.exit(1);
	}

	const result = checkConvexDeployTarget({
		deployOutput: readFileSync(logPath, "utf8"),
		frontendConvexUrl,
	});

	if (!result.ok) {
		console.error(result.error.message);
		process.exit(1);
	}

	console.log(
		`Convex deploy target matches frontend URL: ${frontendConvexUrl}`,
	);
}

main();
