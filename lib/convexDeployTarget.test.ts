import { describe, expect, it } from "vite-plus/test";
import {
	checkConvexDeployKey,
	checkConvexDeployTarget,
	deployedConvexUrl,
	deploymentNameFromConvexUrl,
	normalizeConvexUrl,
} from "./convexDeployTarget";

const PROD_URL = "https://upbeat-camel-877.convex.cloud";
const DEV_URL = "https://focused-cobra-381.convex.cloud";

describe("normalizeConvexUrl", () => {
	it("trims whitespace and a trailing slash", () => {
		expect(normalizeConvexUrl(` ${PROD_URL}/ `)).toBe(PROD_URL);
	});
});

describe("deployedConvexUrl", () => {
	it("reads the deployed URL from Convex CLI output", () => {
		const result = deployedConvexUrl(
			`Deploying to ${PROD_URL}...\n✔ Deployed Convex functions to ${PROD_URL}\n`,
		);

		expect(result).toEqual({ ok: true, value: PROD_URL });
	});

	it("reads a URL wrapped in ANSI color codes", () => {
		const result = deployedConvexUrl(
			`\u001B[32m✔\u001B[39m Deployed Convex functions to ${PROD_URL}\n`,
		);

		expect(result).toEqual({ ok: true, value: PROD_URL });
	});

	it("fails when the deploy output has no deployed URL", () => {
		const result = deployedConvexUrl("Convex deploy failed.");

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.message).toBe(
				"Convex deploy output did not include the deployed URL.",
			);
		}
	});
});

describe("checkConvexDeployTarget", () => {
	it("accepts a deploy whose target matches the frontend Convex URL", () => {
		const result = checkConvexDeployTarget({
			deployOutput: `✔ Deployed Convex functions to ${PROD_URL}\n`,
			frontendConvexUrl: `${PROD_URL}/`,
		});

		expect(result).toEqual({ ok: true, value: undefined });
	});

	it("rejects a deploy that pushed functions to a different deployment", () => {
		const result = checkConvexDeployTarget({
			deployOutput: `✔ Deployed Convex functions to ${DEV_URL}\n`,
			frontendConvexUrl: PROD_URL,
		});

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.message).toBe(
				`Convex deployed to ${DEV_URL}, but the frontend uses ${PROD_URL}. Set CONVEX_DEPLOY_KEY to a production deploy key for the frontend Convex deployment.`,
			);
		}
	});

	it("rejects a missing frontend Convex URL", () => {
		const result = checkConvexDeployTarget({
			deployOutput: `✔ Deployed Convex functions to ${PROD_URL}\n`,
			frontendConvexUrl: "  ",
		});

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.message).toBe("VITE_CONVEX_URL is missing.");
		}
	});
});

describe("deploymentNameFromConvexUrl", () => {
	it("reads the deployment name from a Convex Cloud URL", () => {
		expect(deploymentNameFromConvexUrl(`${PROD_URL}/`)).toEqual({
			ok: true,
			value: "upbeat-camel-877",
		});
	});
});

describe("checkConvexDeployKey", () => {
	const prodKey = "prod:upbeat-camel-877|deploy-secret";

	it("accepts a production key for the frontend Convex deployment", () => {
		expect(
			checkConvexDeployKey({
				deployKey: ` ${prodKey} `,
				frontendConvexUrl: PROD_URL,
			}),
		).toEqual({ ok: true, value: undefined });
	});

	it("rejects a key with no separator and does not echo the secret", () => {
		const result = checkConvexDeployKey({
			deployKey: "prod:upbeat-camel-877",
			frontendConvexUrl: PROD_URL,
		});

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.message).toBe(
				'CONVEX_DEPLOY_KEY is missing a "|" separator or secret. A production deploy key looks like prod:<deployment>|<secret>.',
			);
			expect(result.error.message).not.toContain("deploy-secret");
		}
	});

	it("rejects a development deploy key", () => {
		const result = checkConvexDeployKey({
			deployKey: "dev:focused-cobra-381|deploy-secret",
			frontendConvexUrl: PROD_URL,
		});

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.message).toBe(
				"CONVEX_DEPLOY_KEY is not a production deployment key. Use a prod:<deployment>|<secret> key for the frontend Convex deployment.",
			);
		}
	});

	it("rejects a production key for a different deployment", () => {
		const result = checkConvexDeployKey({
			deployKey: "prod:focused-cobra-381|deploy-secret",
			frontendConvexUrl: PROD_URL,
		});

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.message).toBe(
				`CONVEX_DEPLOY_KEY targets focused-cobra-381, but the frontend uses ${PROD_URL}.`,
			);
			expect(result.error.message).not.toContain("deploy-secret");
		}
	});
});
