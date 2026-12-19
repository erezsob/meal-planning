import { describe, expect, it } from "vite-plus/test";
import {
	shoppingDragClampOffset,
	shoppingDragIndexFromOffset,
	shoppingDragShiftY,
	shoppingDragSlot,
} from "./shoppingListDrag";

const rows = [
	{ id: "milk", top: 100, height: 48 },
	{ id: "tea", top: 156, height: 48 },
	{ id: "eggs", top: 212, height: 48 },
];

describe("shoppingDragShiftY", () => {
	it("moves rows between the start and target to open a gap", () => {
		expect(
			shoppingDragShiftY({
				index: 0,
				fromIndex: 2,
				toIndex: 0,
				slot: 56,
			}),
		).toBe(56);
		expect(
			shoppingDragShiftY({
				index: 1,
				fromIndex: 2,
				toIndex: 0,
				slot: 56,
			}),
		).toBe(56);
		expect(
			shoppingDragShiftY({
				index: 2,
				fromIndex: 2,
				toIndex: 0,
				slot: 56,
			}),
		).toBe(0);
		expect(
			shoppingDragShiftY({
				index: 1,
				fromIndex: 0,
				toIndex: 1,
				slot: 56,
			}),
		).toBe(-56);
	});
});

describe("shoppingDragIndexFromOffset", () => {
	it("changes place after the drag passes halfway into the next slot", () => {
		expect(
			shoppingDragIndexFromOffset({
				fromIndex: 2,
				offsetY: -20,
				slot: 56,
				count: 3,
			}),
		).toBe(2);
		expect(
			shoppingDragIndexFromOffset({
				fromIndex: 2,
				offsetY: -40,
				slot: 56,
				count: 3,
			}),
		).toBe(1);
		expect(
			shoppingDragIndexFromOffset({
				fromIndex: 0,
				offsetY: 120,
				slot: 56,
				count: 3,
			}),
		).toBe(2);
	});
});

describe("shoppingDragClampOffset", () => {
	it("stops the dragged row at the section edges", () => {
		expect(shoppingDragClampOffset({ offsetY: -200, fromIndex: 2, rows })).toBe(
			-112,
		);
		expect(shoppingDragClampOffset({ offsetY: 80, fromIndex: 2, rows })).toBe(
			0,
		);
	});
});

describe("shoppingDragSlot", () => {
	it("uses the distance between neighbouring row tops", () => {
		expect(shoppingDragSlot(rows)).toBe(56);
	});
});
