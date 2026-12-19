import { describe, expect, it } from "vite-plus/test";
import {
	conditionTimeout,
	dbNotReady,
	dbTimeout,
	getErrorMessage,
	isDbError,
	isWaitError,
	maxRetriesExceeded,
	queryFailed,
	toError,
} from "./errors";

describe("Error constructors", () => {
	describe("DbError constructors", () => {
		it("dbNotReady creates DB_NOT_READY error with default message", () => {
			const error = dbNotReady();
			expect(error).toEqual({
				type: "DB_NOT_READY",
				message: "Database not initialized",
			});
		});

		it("queryFailed creates QUERY_FAILED error", () => {
			const cause = new Error("boom");
			const error = queryFailed("Failed", cause);
			expect(error).toEqual({
				type: "QUERY_FAILED",
				message: "Failed",
				cause,
			});
		});

		it("dbTimeout creates TIMEOUT error with default message", () => {
			const error = dbTimeout();
			expect(error).toEqual({
				type: "TIMEOUT",
				message: "Database operation timed out",
			});
		});
	});

	describe("WaitError constructors", () => {
		it("conditionTimeout creates CONDITION_TIMEOUT error", () => {
			const error = conditionTimeout(5);
			expect(error).toEqual({
				type: "CONDITION_TIMEOUT",
				message: "Condition not met after 5 attempts",
				attempts: 5,
			});
		});

		it("maxRetriesExceeded creates MAX_RETRIES_EXCEEDED error - singular", () => {
			const error = maxRetriesExceeded(1);
			expect(error.message).toBe("Operation failed after 1 retry attempt");
		});

		it("maxRetriesExceeded creates MAX_RETRIES_EXCEEDED error - plural", () => {
			const error = maxRetriesExceeded(3);
			expect(error.message).toBe("Operation failed after 3 retry attempts");
		});

		it("maxRetriesExceeded includes lastError when provided", () => {
			const lastError = new Error("last");
			const error = maxRetriesExceeded(2, lastError);
			expect(error.type).toBe("MAX_RETRIES_EXCEEDED");
			if (error.type === "MAX_RETRIES_EXCEEDED") {
				expect(error.lastError).toBe(lastError);
			}
		});
	});
});

describe("Error utilities", () => {
	describe("toError", () => {
		it("returns Error instance unchanged", () => {
			const original = new Error("test");
			expect(toError(original)).toBe(original);
		});

		it("wraps string in Error", () => {
			const result = toError("string error");
			expect(result).toBeInstanceOf(Error);
			expect(result.message).toBe("string error");
		});

		it("wraps number in Error", () => {
			const result = toError(42);
			expect(result.message).toBe("42");
		});

		it("wraps object in Error", () => {
			const result = toError({ foo: "bar" });
			expect(result.message).toBe("[object Object]");
		});
	});

	describe("getErrorMessage", () => {
		it("returns message from domain error", () => {
			const error = queryFailed("Could not save plan");
			expect(getErrorMessage(error)).toBe("Could not save plan");
		});

		it("returns message from standard Error", () => {
			const error = new Error("standard error");
			expect(getErrorMessage(error)).toBe("standard error");
		});

		it("returns string error directly", () => {
			expect(getErrorMessage("string error")).toBe("string error");
		});

		it("returns 'Unknown error' for null", () => {
			expect(getErrorMessage(null)).toBe("Unknown error");
		});

		it("returns 'Unknown error' for undefined", () => {
			expect(getErrorMessage(undefined)).toBe("Unknown error");
		});

		it("converts other types to string", () => {
			expect(getErrorMessage(42)).toBe("42");
		});

		it("returns 'Unknown error' for a plain object", () => {
			expect(getErrorMessage({ foo: "bar" })).toBe("Unknown error");
		});
	});

	describe("isDbError", () => {
		it("returns true for DB_NOT_READY", () => {
			expect(isDbError(dbNotReady())).toBe(true);
		});

		it("returns true for QUERY_FAILED", () => {
			expect(isDbError(queryFailed("test"))).toBe(true);
		});

		it("returns true for TIMEOUT", () => {
			expect(isDbError(dbTimeout())).toBe(true);
		});

		it("returns false for WaitError", () => {
			expect(isDbError(conditionTimeout(1))).toBe(false);
		});

		it("returns false for non-error objects", () => {
			expect(isDbError({ type: "UNKNOWN", message: "test" })).toBe(false);
		});

		it("returns false for null", () => {
			expect(isDbError(null)).toBe(false);
		});
	});

	describe("isWaitError", () => {
		it("returns true for CONDITION_TIMEOUT", () => {
			expect(isWaitError(conditionTimeout(3))).toBe(true);
		});

		it("returns true for MAX_RETRIES_EXCEEDED", () => {
			expect(isWaitError(maxRetriesExceeded(5))).toBe(true);
		});

		it("returns false for DbError", () => {
			expect(isWaitError(dbTimeout())).toBe(false);
		});
	});
});
