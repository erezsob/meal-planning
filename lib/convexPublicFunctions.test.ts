import { describe, expect, it, vi } from "vite-plus/test";
import {
	checkConvexPublicFunctions,
	checkConvexQueryBody,
	PRODUCTION_PUBLIC_QUERIES,
} from "./convexPublicFunctions";

const PROD_URL = "https://upbeat-camel-877.convex.cloud";

describe("checkConvexQueryBody", () => {
	it("accepts a successful Convex query response", () => {
		expect(
			checkConvexQueryBody(
				{ status: "success", value: [] },
				"shoppingList:get",
			),
		).toEqual({ ok: true, value: undefined });
	});

	it("rejects a redacted production query error", () => {
		const result = checkConvexQueryBody(
			{ status: "error", errorMessage: "Server Error" },
			"shoppingList:get",
		);

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.message).toBe(
				"Convex query shoppingList:get did not succeed. The frontend Convex deployment may be missing that public function.",
			);
		}
	});
});

describe("checkConvexPublicFunctions", () => {
	it("queries each public function on the frontend Convex URL", async () => {
		const fetchQuery = vi.fn(async (_input: RequestInfo | URL) =>
			Response.json({ status: "success", value: [] }),
		);

		const result = await checkConvexPublicFunctions({
			frontendConvexUrl: `${PROD_URL}/`,
			fetchQuery,
		});

		expect(result).toEqual({ ok: true, value: undefined });
		expect(fetchQuery).toHaveBeenCalledTimes(PRODUCTION_PUBLIC_QUERIES.length);
		expect(
			fetchQuery.mock.calls.map((call) =>
				typeof call[0] === "string" ? call[0] : "",
			),
		).toEqual(PRODUCTION_PUBLIC_QUERIES.map(() => `${PROD_URL}/api/query`));
	});

	it("fails when a public function query does not succeed", async () => {
		const fetchQuery = vi.fn(
			async (_input: RequestInfo | URL, init?: RequestInit) => {
				const body = JSON.parse(
					typeof init?.body === "string" ? init.body : "{}",
				) as { path: string };
				if (body.path === "shoppingList:get") {
					return Response.json({
						status: "error",
						errorMessage: "Server Error",
					});
				}
				return Response.json({ status: "success", value: [] });
			},
		);

		const result = await checkConvexPublicFunctions({
			frontendConvexUrl: PROD_URL,
			fetchQuery,
		});

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error.message).toBe(
				"Convex query shoppingList:get did not succeed. The frontend Convex deployment may be missing that public function.",
			);
		}
	});
});
