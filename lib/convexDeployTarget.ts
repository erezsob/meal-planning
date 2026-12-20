import { err, ok, type Result } from "./fp";

/** Separator between a Convex deploy key's deployment prefix and its secret. */
const DEPLOY_KEY_SEPARATOR = "|";

/** Prefix of a production Convex deployment deploy key. */
const PROD_DEPLOY_KEY_PREFIX = "prod:";

/** Host suffix of a Convex Cloud deployment URL. */
const CONVEX_CLOUD_HOST_SUFFIX = ".convex.cloud";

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

/**
 * Reads the Convex Cloud deployment name from a frontend Convex URL.
 *
 * @param frontendConvexUrl - `VITE_CONVEX_URL` used for the frontend build
 */
export function deploymentNameFromConvexUrl(
	frontendConvexUrl: string,
): Result<string, Error> {
	const frontendUrl = normalizeConvexUrl(frontendConvexUrl);

	if (frontendUrl.length === 0) {
		return err(new Error("VITE_CONVEX_URL is missing."));
	}

	const host = frontendUrl.replace(/^https:\/\//, "");
	if (
		!frontendUrl.startsWith("https://") ||
		!host.endsWith(CONVEX_CLOUD_HOST_SUFFIX)
	) {
		return err(
			new Error(
				`VITE_CONVEX_URL must be an https://<deployment>${CONVEX_CLOUD_HOST_SUFFIX} URL.`,
			),
		);
	}

	const deploymentName = host.slice(0, -CONVEX_CLOUD_HOST_SUFFIX.length);
	if (deploymentName.length === 0 || deploymentName.includes(".")) {
		return err(
			new Error(
				`VITE_CONVEX_URL must be an https://<deployment>${CONVEX_CLOUD_HOST_SUFFIX} URL.`,
			),
		);
	}

	return ok(deploymentName);
}

/**
 * Fails before deploy when `CONVEX_DEPLOY_KEY` is malformed or names a
 * deployment other than the one in the frontend Convex URL.
 * Error messages never include the key secret.
 *
 * @param args.deployKey - `CONVEX_DEPLOY_KEY` value
 * @param args.frontendConvexUrl - `VITE_CONVEX_URL` used for the frontend build
 */
export function checkConvexDeployKey(args: {
	deployKey: string;
	frontendConvexUrl: string;
}): Result<void, Error> {
	const deployKey = args.deployKey.trim();
	const expectedName = deploymentNameFromConvexUrl(args.frontendConvexUrl);
	if (!expectedName.ok) {
		return expectedName;
	}

	const separatorIndex = deployKey.indexOf(DEPLOY_KEY_SEPARATOR);
	if (separatorIndex <= 0 || separatorIndex === deployKey.length - 1) {
		return err(
			new Error(
				'CONVEX_DEPLOY_KEY is missing a "|" separator or secret. A production deploy key looks like prod:<deployment>|<secret>.',
			),
		);
	}

	const prefix = deployKey.slice(0, separatorIndex);
	if (!prefix.startsWith(PROD_DEPLOY_KEY_PREFIX)) {
		return err(
			new Error(
				"CONVEX_DEPLOY_KEY is not a production deployment key. Use a prod:<deployment>|<secret> key for the frontend Convex deployment.",
			),
		);
	}

	const deploymentName = prefix.slice(PROD_DEPLOY_KEY_PREFIX.length);
	if (deploymentName !== expectedName.value) {
		return err(
			new Error(
				`CONVEX_DEPLOY_KEY targets ${deploymentName}, but the frontend uses ${normalizeConvexUrl(args.frontendConvexUrl)}.`,
			),
		);
	}

	return ok(undefined);
}
