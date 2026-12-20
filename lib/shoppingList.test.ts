import { describe, expect, it } from "vite-plus/test";
import {
	addShoppingTexts,
	buildAddToListConfirmation,
	bumpShoppingItemCount,
	collapseShoppingItems,
	deleteShoppingItem,
	editShoppingItem,
	findShoppingItemByName,
	grocerySourcesFromCustomPlans,
	grocerySourcesFromMainGrid,
	grocerySourcesHaveItems,
	moveShoppingItem,
	parseShoppingPiece,
	reorderShoppingItems,
	reorderShoppingSection,
	setShoppingItemChecked,
	shoppingItemDisplay,
	shoppingItemKey,
	shoppingListsEqual,
	splitShoppingText,
	type ShoppingItem,
} from "./shoppingList";
import {
	createDefaultCustomPlansContent,
	createDefaultMainGridContent,
} from "./weekPlanTypes";

const item = (
	overrides: Partial<ShoppingItem> & Pick<ShoppingItem, "id" | "name">,
): ShoppingItem => ({
	count: 1,
	checked: false,
	...overrides,
});

describe("splitShoppingText", () => {
	it("splits on commas and newlines", () => {
		expect(splitShoppingText("eggs, milk\ntea")).toEqual([
			"eggs",
			"milk",
			"tea",
		]);
	});

	it("keeps a comma between digits", () => {
		expect(splitShoppingText("1,5 kg flour")).toEqual(["1,5 kg flour"]);
	});

	it("strips leading list markers", () => {
		expect(splitShoppingText("- eggs\n* milk\n1. tea")).toEqual([
			"eggs",
			"milk",
			"tea",
		]);
	});

	it("does not split on the word and", () => {
		expect(splitShoppingText("salt and pepper")).toEqual(["salt and pepper"]);
	});
});

describe("parseShoppingPiece", () => {
	it("reads a trailing count and otherwise uses 1", () => {
		expect(parseShoppingPiece("milk x 2")).toEqual({ name: "milk", count: 2 });
		expect(parseShoppingPiece("milk")).toEqual({ name: "milk", count: 1 });
	});
});

describe("shoppingItemKey", () => {
	it("trims spaces and ignores case", () => {
		expect(shoppingItemKey(" Eggs ")).toBe(shoppingItemKey("eggs"));
	});
});

describe("collapseShoppingItems", () => {
	it("merges duplicate names into the first id, adds counts, and stays unfinished when any duplicate is unfinished", () => {
		expect(
			collapseShoppingItems([
				item({
					id: "first",
					name: "Milk",
					count: 1,
					checked: true,
					displayText: "Milk x 1",
				}),
				item({ id: "second", name: "milk", count: 2, checked: false }),
			]),
		).toEqual([item({ id: "first", name: "Milk", count: 3, checked: false })]);
	});

	it("collapses parsed pieces from one typed line with the same name key", () => {
		expect(
			addShoppingTexts({
				items: [],
				texts: ["Eggs, eggs x 2"],
				createId: () => "eggs-1",
			}),
		).toEqual([item({ id: "eggs-1", name: "Eggs", count: 3 })]);
	});
});

describe("shoppingItemDisplay", () => {
	it("shows the name for count 1 and name x N for higher counts", () => {
		expect(shoppingItemDisplay(item({ id: "1", name: "milk" }))).toBe("milk");
		expect(shoppingItemDisplay(item({ id: "1", name: "milk", count: 3 }))).toBe(
			"milk x 3",
		);
	});

	it("shows confirmed display text without changing identity", () => {
		const edited = item({
			id: "milk-1",
			name: "milk",
			count: 5,
			displayText: "milk x 5",
		});
		expect(shoppingItemDisplay(edited)).toBe("milk x 5");
		expect(shoppingItemKey(edited.name)).toBe("milk");
	});
});

describe("addShoppingTexts", () => {
	it("places new items at the top in written order", () => {
		const next = addShoppingTexts({
			items: [item({ id: "tea-1", name: "tea" })],
			texts: ["dish soap, eggs"],
			createId: (() => {
				const ids = ["soap-1", "eggs-1"];
				return () => ids.shift() ?? "extra";
			})(),
		});
		expect(next.map((entry) => entry.name)).toEqual([
			"dish soap",
			"eggs",
			"tea",
		]);
	});

	it("starts a bought identical item over at the top", () => {
		expect(
			addShoppingTexts({
				items: [
					item({ id: "eggs-1", name: "eggs", count: 2, checked: true }),
					item({ id: "tea-1", name: "tea" }),
				],
				texts: ["Eggs"],
				createId: () => "new",
			}),
		).toEqual([
			item({ id: "eggs-1", name: "eggs", count: 1, checked: false }),
			item({ id: "tea-1", name: "tea" }),
		]);
	});

	it("raises the count of an unfinished identical item", () => {
		expect(
			addShoppingTexts({
				items: [item({ id: "milk-1", name: "milk", count: 2 })],
				texts: ["milk"],
				createId: () => "new",
			}),
		).toEqual([item({ id: "milk-1", name: "milk", count: 3 })]);
	});
});

describe("editShoppingItem", () => {
	it("keeps the previous item when the edit is empty", () => {
		const items = [item({ id: "milk-1", name: "milk", count: 2 })];
		expect(editShoppingItem({ items, id: "milk-1", text: "  " })).toEqual(
			items,
		);
	});

	it("merges an edit that matches another item and adds the counts", () => {
		expect(
			editShoppingItem({
				items: [
					item({ id: "milk-1", name: "milk" }),
					item({ id: "eggs-1", name: "eggs" }),
				],
				id: "eggs-1",
				text: "Milk",
			}),
		).toEqual([item({ id: "milk-1", name: "milk", count: 2 })]);
	});
});

describe("setShoppingItemChecked", () => {
	it("checks an item without moving it", () => {
		expect(
			setShoppingItemChecked({
				items: [
					item({ id: "tea-1", name: "tea" }),
					item({ id: "milk-1", name: "milk" }),
				],
				id: "tea-1",
				checked: true,
			}),
		).toEqual([
			item({ id: "tea-1", name: "tea", checked: true }),
			item({ id: "milk-1", name: "milk" }),
		]);
	});
});

describe("deleteShoppingItem", () => {
	it("removes the item with that id", () => {
		expect(
			deleteShoppingItem({
				items: [
					item({ id: "tea-1", name: "tea" }),
					item({ id: "milk-1", name: "milk" }),
				],
				id: "tea-1",
			}),
		).toEqual([item({ id: "milk-1", name: "milk" })]);
	});
});

describe("bumpShoppingItemCount", () => {
	it("raises the count by 1 and clears confirmed display text", () => {
		expect(
			bumpShoppingItemCount({
				items: [
					item({
						id: "milk-1",
						name: "milk",
						count: 2,
						displayText: "milk x 2",
					}),
				],
				id: "milk-1",
			}),
		).toEqual([item({ id: "milk-1", name: "milk", count: 3 })]);
	});
});

describe("reorderShoppingItems", () => {
	it("stores the given id order", () => {
		expect(
			reorderShoppingItems({
				items: [
					item({ id: "tea-1", name: "tea" }),
					item({ id: "milk-1", name: "milk" }),
				],
				orderedIds: ["milk-1", "tea-1"],
			}).map((entry) => entry.id),
		).toEqual(["milk-1", "tea-1"]);
	});
});

describe("reorderShoppingSection", () => {
	it("reorders one checked group and leaves the other group in place", () => {
		expect(
			reorderShoppingSection({
				items: [
					item({ id: "tea-1", name: "tea" }),
					item({ id: "milk-1", name: "milk", checked: true }),
					item({ id: "eggs-1", name: "eggs" }),
				],
				checked: false,
				orderedIds: ["eggs-1", "tea-1"],
			}).map((entry) => entry.id),
		).toEqual(["eggs-1", "milk-1", "tea-1"]);
	});
});

describe("moveShoppingItem", () => {
	it("moves an item within the list bounds", () => {
		expect(
			moveShoppingItem({
				items: [
					item({ id: "tea-1", name: "tea" }),
					item({ id: "milk-1", name: "milk" }),
				],
				id: "tea-1",
				toIndex: 1,
			}).map((entry) => entry.id),
		).toEqual(["milk-1", "tea-1"]);
	});
});

describe("grocerySources", () => {
	it("reads This week and Previous week grocery text from a main grid", () => {
		const content = createDefaultMainGridContent();
		content.weekdays.monday.grocery = "eggs";
		content.weeklyLunch.grocery = "rice";
		content.backlog[0].grocery = "tea";
		expect(grocerySourcesFromMainGrid(content)).toEqual(
			expect.arrayContaining([
				{ grocery: "eggs", lineLabel: "Monday" },
				{ grocery: "rice", lineLabel: "Weekly lunch" },
				{ grocery: "tea", lineLabel: "Backlog" },
			]),
		);
	});

	it("reads Custom plan grocery text", () => {
		const content = createDefaultCustomPlansContent();
		content.rows[0] = { category: "Bake", dish: "Bread", grocery: "flour" };
		expect(grocerySourcesFromCustomPlans(content)).toEqual([
			{ grocery: "flour", lineLabel: "Bake" },
		]);
	});

	it("reports empty grocery sources", () => {
		expect(
			grocerySourcesHaveItems(
				grocerySourcesFromMainGrid(createDefaultMainGridContent()),
			),
		).toBe(false);
	});
});

describe("buildAddToListConfirmation", () => {
	it("collapses identical names and keeps every source label", () => {
		expect(
			buildAddToListConfirmation({
				sources: [
					{ grocery: "eggs", lineLabel: "Monday" },
					{ grocery: "Eggs", lineLabel: "Tuesday" },
				],
				items: [],
			}),
		).toEqual([
			{
				name: "eggs",
				count: 2,
				sourceLabels: ["Monday", "Tuesday"],
				alreadyOnList: false,
				nextCount: 2,
			},
		]);
	});

	it("finds an unfinished item already on the list with the name key", () => {
		expect(
			buildAddToListConfirmation({
				sources: [{ grocery: " Eggs ", lineLabel: "Monday" }],
				items: [item({ id: "eggs-1", name: "eggs", count: 1 })],
			})[0],
		).toMatchObject({
			alreadyOnList: true,
			nextCount: 2,
		});
	});

	it("does not treat a checked identical item as already on the list", () => {
		expect(
			buildAddToListConfirmation({
				sources: [{ grocery: "eggs", lineLabel: "Monday" }],
				items: [item({ id: "eggs-1", name: "eggs", count: 2, checked: true })],
			})[0],
		).toMatchObject({
			alreadyOnList: false,
			nextCount: 1,
		});
	});
});

describe("findShoppingItemByName", () => {
	it("matches a stored name with surrounding spaces", () => {
		expect(
			findShoppingItemByName([item({ id: "eggs-1", name: " Eggs " })], "eggs")
				?.id,
		).toBe("eggs-1");
	});
});

describe("shoppingListsEqual", () => {
	const milk = item({ id: "milk-1", name: "milk", count: 2 });
	const tea = item({ id: "tea-1", name: "tea" });

	it("treats lists with the same items, order, and fields as equal", () => {
		expect(shoppingListsEqual([milk, tea], [{ ...milk }, { ...tea }])).toBe(
			true,
		);
	});

	it("treats a difference in one field as unequal", () => {
		expect(shoppingListsEqual([milk, tea], [{ ...milk, count: 3 }, tea])).toBe(
			false,
		);
	});

	it("treats a difference in order as unequal", () => {
		expect(shoppingListsEqual([milk, tea], [tea, milk])).toBe(false);
	});
});
