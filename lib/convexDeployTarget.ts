import { err, ok, type Result } from "./fp";

/** Convex CLI success line written after functions are pushed. */
const CONVEX_DEPLOYED_URL_PATTERN =
	/Deployed Convex functions to (https:\/\/[^\s]+)/g;

/** Escape character that starts a CSI color sequence. */
const ANSI_ESCAPE = "\u001B";

/**
 * Removes CSI color sequences the Convex CLI may wrap around log lines.
 *
 * @param text - Raw Convex CLI output
 */
function stripAnsiColors(text: string): string {
	return text
		.split(ANSI_ESCAPE)
		.map((segment, index) =>
			index === 0 ? segment : segment.replace(/^\[[0-9;]*m/, ""),
		)
		.join("");
}

/**
 * Strips whitespace and a trailing slash so deploy URLs can be compared.
 *
 * @param url - Convex deployment URL from the frontend env or CLI output
 */
export function normalizeConvexUrl(url: string): string {
	return url.trim().replace(/\/+$/, "");
}

/**
 * Reads the deployment URL from `convex deploy` output.
 *
 * @param deployOutput - Combined stdout and stderr from the Convex CLI
 */
export function deployedConvexUrl(deployOutput: string): Result<string, Error> {
	const plainOutput = stripAnsiColors(deployOutput);
	const matches = [...plainOutput.matchAll(CONVEX_DEPLOYED_URL_PATTERN)];
	const deployedUrl = matches.at(-1)?.[1];

	if (deployedUrl === undefined) {
		return err(
			new Error("Convex deploy output did not include the deployed URL."),
		);
	}

	return ok(normalizeConvexUrl(deployedUrl));
}

/**
 * Fails when the Convex deployment that received the functions is not the
 * deployment URL baked into the frontend build.
 *
 * @param args.deployOutput - Combined stdout and stderr from `convex deploy`
 * @param args.frontendConvexUrl - `VITE_CONVEX_URL` used for the frontend build
 */
export function checkConvexDeployTarget(args: {
	deployOutput: string;
	frontendConvexUrl: string;
}): Result<void, Error> {
	const frontendUrl = normalizeConvexUrl(args.frontendConvexUrl);

	if (frontendUrl.length === 0) {
		return err(new Error("VITE_CONVEX_URL is missing."));
	}

	const deployed = deployedConvexUrl(args.deployOutput);
	if (!deployed.ok) {
		return deployed;
	}

	if (deployed.value !== frontendUrl) {
		return err(
			new Error(
				`Convex deployed to ${deployed.value}, but the frontend uses ${frontendUrl}. Set CONVEX_DEPLOY_KEY to a production deploy key for the frontend Convex deployment.`,
			),
		);
	}

	return ok(undefined);
}
