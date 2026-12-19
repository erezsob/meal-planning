import { describe, expect, it } from "vite-plus/test";
import { nextPlanTableFieldId, planTableTypedKey } from "./planTableSelection";

const fields = ["a", "b", "c", "d", "e", "f"] as const;

describe("nextPlanTableFieldId", () => {
	it("moves across a two-column row and stops at the edge", () => {
		expect(
			nextPlanTableFieldId({
				fieldIds: fields,
				selectedId: "a",
				columnCount: 2,
				move: "right",
			}),
		).toBe("b");
		expect(
			nextPlanTableFieldId({
				fieldIds: fields,
				selectedId: "b",
				columnCount: 2,
				move: "right",
			}),
		).toBe("b");
		expect(
			nextPlanTableFieldId({
				fieldIds: fields,
				selectedId: "b",
				columnCount: 2,
				move: "down",
			}),
		).toBe("d");
	});

	it("tabs in reading order and stays on the last field", () => {
		expect(
			nextPlanTableFieldId({
				fieldIds: fields,
				selectedId: "b",
				columnCount: 2,
				move: "next",
			}),
		).toBe("c");
		expect(
			nextPlanTableFieldId({
				fieldIds: fields,
				selectedId: "f",
				columnCount: 2,
				move: "next",
			}),
		).toBe("f");
	});
});

describe("planTableTypedKey", () => {
	const plain = {
		metaKey: false,
		ctrlKey: false,
		altKey: false,
		isComposing: false,
	};

	it("returns a typed character and ignores shortcuts", () => {
		expect(planTableTypedKey({ ...plain, key: "P" })).toBe("P");
		expect(planTableTypedKey({ ...plain, key: "Enter" })).toBeNull();
		expect(planTableTypedKey({ ...plain, key: "c", metaKey: true })).toBeNull();
	});
});
