import { HOUSEHOLD_ID } from "./constants";
import { normalizeConvexUrl } from "./convexDeployTarget";
import { err, ok, tryCatchAsync, type Result } from "./fp";

/** Public Convex HTTP query path. */
const CONVEX_QUERY_PATH = "/api/query";

/** JSON response format requested from the Convex HTTP query API. */
const CONVEX_QUERY_FORMAT = "json";

/** Public queries the production frontend loads on the week plan and shopping list. */
export const PRODUCTION_PUBLIC_QUERIES = [
	"planSections:getHome",
	"shoppingList:get",
] as const;

/**
 * Reads a Convex HTTP query body and fails unless the query succeeded.
 * Production error text is redacted, so success is the only reliable signal.
 *
 * @param body - Parsed JSON body from `/api/query`
 * @param queryPath - Public function path that was queried
 */
export function checkConvexQueryBody(
	body: unknown,
	queryPath: string,
): Result<void, Error> {
	if (!isQueryResponse(body) || body.status !== "success") {
		return err(
			new Error(
				`Convex query ${queryPath} did not succeed. The frontend Convex deployment may be missing that public function.`,
			),
		);
	}

	return ok(undefined);
}

/**
 * Queries the frontend Convex URL for each public function the app loads.
 *
 * @param args.frontendConvexUrl - Convex URL baked into the frontend build
 * @param args.fetchQuery - HTTP fetch implementation, replaced in tests
 */
export async function checkConvexPublicFunctions(args: {
	frontendConvexUrl: string;
	fetchQuery?: typeof fetch;
}): Promise<Result<void, Error>> {
	const frontendUrl = normalizeConvexUrl(args.frontendConvexUrl);
	if (frontendUrl.length === 0) {
		return err(new Error("VITE_CONVEX_URL is missing."));
	}

	const fetchQuery = args.fetchQuery ?? fetch;
	const results = await Promise.all(
		PRODUCTION_PUBLIC_QUERIES.map((queryPath) =>
			queryPublicFunction({
				frontendUrl,
				queryPath,
				fetchQuery,
			}),
		),
	);

	const failure = results.find((result) => !result.ok);
	if (failure && !failure.ok) {
		return failure;
	}

	return ok(undefined);
}

function isQueryResponse(body: unknown): body is { status: unknown } {
	return typeof body === "object" && body !== null && "status" in body;
}

async function queryPublicFunction(args: {
	frontendUrl: string;
	queryPath: string;
	fetchQuery: typeof fetch;
}): Promise<Result<void, Error>> {
	const response = await tryCatchAsync(
		() =>
			args.fetchQuery(`${args.frontendUrl}${CONVEX_QUERY_PATH}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					path: args.queryPath,
					args: { householdId: HOUSEHOLD_ID },
					format: CONVEX_QUERY_FORMAT,
				}),
			}),
		() =>
			new Error(
				`Convex query ${args.queryPath} could not reach ${args.frontendUrl}.`,
			),
	);

	if (!response.ok) {
		return response;
	}

	if (!response.value.ok) {
		return err(
			new Error(
				`Convex query ${args.queryPath} returned HTTP ${response.value.status} from ${args.frontendUrl}.`,
			),
		);
	}

	const body = await tryCatchAsync(
		async (): Promise<unknown> => response.value.json(),
		() => new Error(`Convex query ${args.queryPath} returned invalid JSON.`),
	);
	if (!body.ok) {
		return body;
	}

	return checkConvexQueryBody(body.value, args.queryPath);
}
