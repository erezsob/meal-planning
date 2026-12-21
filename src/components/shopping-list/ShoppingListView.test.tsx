import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Suspense } from "react";
import type { Mock } from "vite-plus/test";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import {
	addShoppingTexts,
	bumpShoppingItemCount,
	deleteShoppingItem,
	editShoppingItem,
	reorderShoppingItems,
	setShoppingItemChecked,
	type ShoppingItem,
} from "@/lib/shoppingList";
import { TestWrapper } from "@/test/utils";
import { ShoppingListView } from "./ShoppingListView";

let shoppingItems: ShoppingItem[] = [];
let nextItemId = 0;

const mockAddTexts = vi.fn();
const mockSetChecked = vi.fn();
const mockEditItem = vi.fn();
const mockDeleteItem = vi.fn();
const mockBumpCount = vi.fn();
const mockReorder = vi.fn();

vi.mock("convex/react", () => ({
	useMutation: vi.fn(),
}));

vi.mock("convex/_generated/api", () => ({
	api: {
		shoppingList: {
			get: "shoppingList:get",
			addTexts: "shoppingList:addTexts",
			setChecked: "shoppingList:setChecked",
			editItem: "shoppingList:editItem",
			deleteItem: "shoppingList:deleteItem",
			bumpCount: "shoppingList:bumpCount",
			reorder: "shoppingList:reorder",
		},
	},
}));

vi.mock("@convex-dev/react-query", () => ({
	convexQuery: vi.fn(() => ({
		queryKey: ["shoppingList", "get"],
		queryFn: async () => shoppingItems,
	})),
}));

vi.mock("@tanstack/react-query", async () => {
	const actual = await vi.importActual("@tanstack/react-query");
	return {
		...actual,
		useSuspenseQuery: vi.fn(() => ({ data: shoppingItems })),
	};
});

import { useMutation } from "convex/react";
import { useSuspenseQuery } from "@tanstack/react-query";

const renderView = () =>
	render(
		<TestWrapper>
			<Suspense fallback={<div>Loading...</div>}>
				<ShoppingListView />
			</Suspense>
		</TestWrapper>,
	);

const waitForAdds = async (count: number) => {
	await waitFor(() => {
		expect(mockAddTexts).toHaveBeenCalledTimes(count);
	});
};

const syncQuery = () => {
	(useSuspenseQuery as Mock).mockImplementation(() => ({
		data: shoppingItems,
	}));
};

describe("ShoppingListView", () => {
	beforeEach(() => {
		shoppingItems = [];
		nextItemId = 0;
		vi.clearAllMocks();
		syncQuery();
		mockAddTexts.mockImplementation(async ({ texts }: { texts: string[] }) => {
			shoppingItems = addShoppingTexts({
				items: shoppingItems,
				texts,
				createId: () => {
					nextItemId += 1;
					return `id-${nextItemId}`;
				},
			});
			syncQuery();
			return shoppingItems;
		});
		mockSetChecked.mockImplementation(
			async ({ id, checked }: { id: string; checked: boolean }) => {
				shoppingItems = setShoppingItemChecked({
					items: shoppingItems,
					id,
					checked,
				});
				syncQuery();
				return shoppingItems;
			},
		);
		mockEditItem.mockImplementation(
			async ({ id, text }: { id: string; text: string }) => {
				shoppingItems = editShoppingItem({
					items: shoppingItems,
					id,
					text,
				});
				syncQuery();
				return shoppingItems;
			},
		);
		mockDeleteItem.mockImplementation(async ({ id }: { id: string }) => {
			shoppingItems = deleteShoppingItem({ items: shoppingItems, id });
			syncQuery();
			return shoppingItems;
		});
		mockBumpCount.mockImplementation(async ({ id }: { id: string }) => {
			shoppingItems = bumpShoppingItemCount({ items: shoppingItems, id });
			syncQuery();
			return shoppingItems;
		});
		mockReorder.mockImplementation(
			async ({ orderedIds }: { orderedIds: string[] }) => {
				shoppingItems = reorderShoppingItems({
					items: shoppingItems,
					orderedIds,
				});
				syncQuery();
				return shoppingItems;
			},
		);
		(useMutation as Mock).mockImplementation((reference: string) => {
			if (reference === "shoppingList:addTexts") {
				return mockAddTexts;
			}
			if (reference === "shoppingList:setChecked") {
				return mockSetChecked;
			}
			if (reference === "shoppingList:editItem") {
				return mockEditItem;
			}
			if (reference === "shoppingList:deleteItem") {
				return mockDeleteItem;
			}
			if (reference === "shoppingList:bumpCount") {
				return mockBumpCount;
			}
			if (reference === "shoppingList:reorder") {
				return mockReorder;
			}
			return vi.fn();
		});
	});

	it("stays blank except for the add control", () => {
		renderView();
		expect(
			screen.getByRole("heading", { name: "Shopping list" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("textbox", { name: "Add item" }),
		).toBeInTheDocument();
		expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
	});

	it("adds, splits, and counts identical names", async () => {
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "eggs, milk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));

		await waitFor(() => {
			expect(screen.getByText("eggs")).toBeInTheDocument();
		});
		expect(screen.getByText("milk")).toBeInTheDocument();

		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk x 2" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));

		await waitFor(() => {
			expect(screen.getByText("milk x 3")).toBeInTheDocument();
		});
	});

	it("merges milk added twice into one counted row", async () => {
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await screen.findByRole("checkbox", { name: "milk" });
		await waitForAdds(1);

		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));

		await waitFor(() => {
			expect(screen.getByText("milk x 2")).toBeInTheDocument();
		});
		expect(
			screen.getAllByRole("checkbox", { name: /^milk( x \d+)?$/ }),
		).toHaveLength(1);
	});

	it("keeps a comma between digits and ignores the word and", async () => {
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "1,5 kg flour, salt and pepper" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));

		await waitFor(() => {
			expect(screen.getByText("1,5 kg flour")).toBeInTheDocument();
		});
		expect(screen.getByText("salt and pepper")).toBeInTheDocument();
	});

	it("checks, unchecks, edits, and deletes one item", async () => {
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk x 2" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await screen.findByRole("checkbox", { name: "milk x 2" });
		await waitForAdds(1);

		fireEvent.click(screen.getByRole("checkbox", { name: "milk x 2" }));
		await waitFor(() => {
			expect(screen.getByText("Bought (1)")).toBeInTheDocument();
		});
		await waitFor(() => {
			expect(screen.queryByRole("checkbox", { name: "milk x 2" })).toBeNull();
		});
		fireEvent.click(screen.getByText("Bought (1)"));
		expect(screen.getByRole("checkbox", { name: "milk x 2" })).toBeChecked();

		fireEvent.click(screen.getByRole("checkbox", { name: "milk x 2" }));
		await waitFor(() => {
			expect(
				screen.getByRole("checkbox", { name: "milk x 2" }),
			).not.toBeChecked();
		});
		expect(screen.queryByText("Bought (1)")).not.toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: /^milk x 2$/ }));
		const editor = await screen.findByLabelText("Edit milk x 2");
		fireEvent.change(editor, { target: { value: "milk x 5" } });
		fireEvent.keyDown(editor, { key: "Enter" });
		await waitFor(() => {
			expect(screen.getByText("milk x 5")).toBeInTheDocument();
		});

		fireEvent.click(screen.getByRole("button", { name: /^milk x 5$/ }));
		const emptyEditor = screen.getByLabelText("Edit milk x 5");
		fireEvent.change(emptyEditor, { target: { value: "  " } });
		fireEvent.keyDown(emptyEditor, { key: "Enter" });
		expect(screen.getByText("milk x 5")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Delete milk x 5" }));
		await waitFor(() => {
			expect(screen.queryByText("milk x 5")).not.toBeInTheDocument();
		});
	});

	it("merges an edit that matches another item", async () => {
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk, eggs" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await waitFor(() => {
			expect(screen.getByText("eggs")).toBeInTheDocument();
		});
		await waitForAdds(1);
		fireEvent.click(screen.getByRole("button", { name: /^eggs$/ }));
		const editor = await screen.findByLabelText("Edit eggs");
		fireEvent.change(editor, { target: { value: "Milk" } });
		fireEvent.keyDown(editor, { key: "Enter" });

		await waitFor(() => {
			expect(screen.getByText("milk x 2")).toBeInTheDocument();
		});
		expect(screen.queryByText("eggs")).not.toBeInTheDocument();
	});

	it("reorders items from the drag handle", async () => {
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "tea, dish soap" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await screen.findByRole("button", { name: "Reorder tea" });
		await waitForAdds(1);
		fireEvent.keyDown(screen.getByRole("button", { name: "Reorder tea" }), {
			key: "ArrowDown",
		});

		await waitFor(() => {
			const labels = screen
				.getAllByRole("listitem")
				.map((item) => item.textContent);
			expect(labels[0]).toContain("dish soap");
			expect(labels[1]).toContain("tea");
		});
	});

	it("returns a checked identical item unchecked at the top as one", async () => {
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "eggs, tea" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await screen.findByRole("checkbox", { name: "eggs" });
		await waitForAdds(1);
		fireEvent.click(screen.getByRole("checkbox", { name: "eggs" }));
		await waitFor(() => {
			expect(screen.getByText("Bought (1)")).toBeInTheDocument();
		});

		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "Eggs" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await waitForAdds(2);

		await waitFor(() => {
			expect(screen.getByRole("checkbox", { name: "eggs" })).not.toBeChecked();
		});
		expect(screen.queryByText("eggs x 2")).not.toBeInTheDocument();
		expect(screen.queryByText("Bought (1)")).not.toBeInTheDocument();
		const labels = screen
			.getAllByRole("listitem")
			.map((item) => item.textContent);
		expect(labels[0]).toContain("eggs");

		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "eggs" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await waitFor(() => {
			expect(screen.getByText("eggs x 2")).toBeInTheDocument();
		});
	});

	it("shows an error when a save fails", async () => {
		mockAddTexts.mockRejectedValue(new Error("Network error"));
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));

		expect(await screen.findByRole("alert")).toHaveTextContent("Network error");
	});

	it("shows bought items in an accordion below the Bought control", async () => {
		renderView();
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "tea, milk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await screen.findByRole("checkbox", { name: "milk" });
		await waitForAdds(1);
		fireEvent.click(screen.getByRole("checkbox", { name: "milk" }));

		const bought = await screen.findByText("Bought (1)");
		await waitFor(() => {
			expect(screen.queryByRole("checkbox", { name: "milk" })).toBeNull();
		});
		expect(screen.getByRole("checkbox", { name: "tea" })).toBeVisible();

		fireEvent.click(bought);
		const milk = screen.getByRole("checkbox", { name: "milk" });
		expect(milk).toBeChecked();
		expect(
			bought.compareDocumentPosition(milk) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();

		fireEvent.click(bought);
		expect(screen.queryByRole("checkbox", { name: "milk" })).toBeNull();
		expect(screen.getByText("Bought (1)")).toBeVisible();
	});

	it("on a phone uses plus to add and collapses bought items", async () => {
		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: query.includes("max-width"),
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
		renderView();
		expect(
			screen.queryByRole("textbox", { name: "Add item" }),
		).not.toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await screen.findByRole("checkbox", { name: "milk" });
		await waitForAdds(1);
		fireEvent.click(screen.getByRole("checkbox", { name: "milk" }));

		await waitFor(() => {
			expect(screen.queryByRole("checkbox", { name: "milk" })).toBeNull();
		});
		const bought = screen.getByText("Bought (1)");
		expect(bought).toBeVisible();
		fireEvent.click(bought);
		const milk = screen.getByRole("checkbox", { name: "milk" });
		expect(milk).toBeChecked();
		expect(milk).toBeVisible();
		expect(
			bought.compareDocumentPosition(milk) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();

		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: false,
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
	});

	it("on a phone opens an item for editing", async () => {
		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: query.includes("max-width"),
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
		renderView();
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await screen.findByRole("button", { name: "milk" });
		await waitForAdds(1);

		const name = screen.getByRole("button", { name: "milk" });
		fireEvent.pointerDown(name, { clientX: 40, pointerId: 1 });
		fireEvent.pointerUp(name, { clientX: 40, pointerId: 1 });
		fireEvent.click(name);
		const editor = await screen.findByLabelText("Edit milk");
		fireEvent.change(editor, { target: { value: "oat milk" } });
		fireEvent.keyDown(editor, { key: "Enter" });
		await waitFor(() => {
			expect(screen.getByText("oat milk")).toBeInTheDocument();
		});

		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: false,
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
	});

	it("on a phone closes the add field when the keyboard viewport restores", async () => {
		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: query.includes("max-width"),
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
		const listeners = new Set<() => void>();
		let viewportHeight = 844;
		const previousInnerHeight = window.innerHeight;
		Object.defineProperty(window, "innerHeight", {
			configurable: true,
			value: 844,
		});
		Object.defineProperty(window, "visualViewport", {
			configurable: true,
			value: {
				get height() {
					return viewportHeight;
				},
				offsetTop: 0,
				addEventListener: (_type: string, listener: () => void) => {
					listeners.add(listener);
				},
				removeEventListener: (_type: string, listener: () => void) => {
					listeners.delete(listener);
				},
			},
		});
		renderView();
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		const field = screen.getByRole("textbox", { name: "Add item" });
		expect(field).toHaveFocus();

		viewportHeight = 500;
		window.dispatchEvent(new Event("resize"));
		listeners.forEach((listener) => {
			listener();
		});
		await waitFor(() => {
			expect(field.parentElement?.parentElement).toHaveStyle({
				bottom: "344px",
			});
		});
		expect(screen.getByRole("textbox", { name: "Add item" })).toHaveFocus();

		viewportHeight = 844;
		window.dispatchEvent(new Event("resize"));
		listeners.forEach((listener) => {
			listener();
		});
		await waitFor(() => {
			expect(
				screen.queryByRole("textbox", { name: "Add item" }),
			).not.toBeInTheDocument();
		});
		expect(
			screen.getByRole("button", { name: "Add item" }),
		).toBeInTheDocument();

		Object.defineProperty(window, "innerHeight", {
			configurable: true,
			value: previousInnerHeight,
		});
		Object.defineProperty(window, "visualViewport", {
			configurable: true,
			value: undefined,
		});
		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: false,
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
	});

	it("on a phone keeps the add field while adding and hides it on blur", async () => {
		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: query.includes("max-width"),
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
		renderView();
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		const field = screen.getByRole("textbox", { name: "Add item" });
		expect(field).toHaveFocus();
		expect(
			screen.getByRole("button", { name: "Add item" }),
		).not.toHaveTextContent("Add item");

		fireEvent.change(field, { target: { value: "milk" } });
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		await screen.findByRole("checkbox", { name: "milk" });
		await waitForAdds(1);
		expect(screen.getByRole("textbox", { name: "Add item" })).toHaveFocus();

		fireEvent.blur(screen.getByRole("textbox", { name: "Add item" }));
		expect(
			screen.queryByRole("textbox", { name: "Add item" }),
		).not.toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Add item" }),
		).toBeInTheDocument();

		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: false,
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
	});

	it("on a phone swipes an item to delete it", async () => {
		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: query.includes("max-width"),
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
		renderView();
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		fireEvent.change(screen.getByRole("textbox", { name: "Add item" }), {
			target: { value: "milk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add item" }));
		const name = await screen.findByRole("button", { name: "milk" });
		await waitForAdds(1);

		fireEvent.pointerDown(name, { clientX: 180, pointerId: 1 });
		fireEvent.pointerMove(name, { clientX: 100, pointerId: 1 });
		fireEvent.pointerUp(name, { clientX: 100, pointerId: 1 });

		await waitFor(() => {
			expect(screen.queryByRole("button", { name: "milk" })).toBeNull();
		});

		Object.defineProperty(window, "matchMedia", {
			writable: true,
			value: (query: string) => ({
				matches: false,
				media: query,
				onchange: null,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				addListener: () => undefined,
				removeListener: () => undefined,
				dispatchEvent: () => false,
			}),
		});
	});
});
