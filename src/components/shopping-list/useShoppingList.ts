import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { api } from "convex/_generated/api";
import { useMutation } from "convex/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { HOUSEHOLD_ID, SHOPPING_LIST_SAVE_ERROR } from "@/lib/constants";
import { tryCatchAsyncWithMessage } from "@/lib/fp";
import {
	addShoppingTexts,
	bumpShoppingItemCount,
	collapseShoppingItems,
	deleteShoppingItem,
	editShoppingItem,
	moveShoppingItem,
	reorderShoppingItems,
	reorderShoppingSection,
	setShoppingItemChecked,
	shoppingListsEqual,
	type ShoppingItem,
} from "@/lib/shoppingList";

/**
 * Household shopping list with immediate Convex writes and a pending overlay.
 *
 * @returns Items, list actions, a user-facing save error, and a way to clear it
 */
export function useShoppingList() {
	const { data: remoteItems } = useSuspenseQuery(
		convexQuery(api.shoppingList.get, { householdId: HOUSEHOLD_ID }),
	);
	const addTextsMutation = useMutation(api.shoppingList.addTexts);
	const setCheckedMutation = useMutation(api.shoppingList.setChecked);
	const editItemMutation = useMutation(api.shoppingList.editItem);
	const deleteItemMutation = useMutation(api.shoppingList.deleteItem);
	const bumpCountMutation = useMutation(api.shoppingList.bumpCount);
	const reorderMutation = useMutation(api.shoppingList.reorder);

	const [pending, setPending] = useState<ShoppingItem[] | null>(null);
	const [saveError, setSaveError] = useState<string | null>(null);
	const remoteCollapsed = collapseShoppingItems(remoteItems);
	const items = collapseShoppingItems(
		pending && !shoppingListsEqual(pending, remoteCollapsed)
			? pending
			: remoteCollapsed,
	);
	const itemsRef = useRef(items);
	if (!pending) {
		itemsRef.current = items;
	}
	const remoteRef = useRef(remoteItems);
	remoteRef.current = remoteItems;
	const writeChain = useRef(Promise.resolve());

	useEffect(() => {
		if (
			pending &&
			shoppingListsEqual(pending, collapseShoppingItems(remoteItems))
		) {
			setPending(null);
		}
	}, [pending, remoteItems]);

	const persist = useCallback(
		async (
			transform: (current: ShoppingItem[]) => ShoppingItem[],
			save: (next: ShoppingItem[]) => Promise<ShoppingItem[]>,
		): Promise<boolean> => {
			let savedOk = false;
			const run = writeChain.current.then(async () => {
				const next = collapseShoppingItems(transform(itemsRef.current));
				itemsRef.current = next;
				setPending(next);
				const result = await tryCatchAsyncWithMessage(
					() => save(next),
					SHOPPING_LIST_SAVE_ERROR,
				);
				if (result.ok) {
					const saved = collapseShoppingItems(result.value);
					itemsRef.current = saved;
					setSaveError(null);
					setPending(saved);
					savedOk = true;
				} else {
					itemsRef.current = collapseShoppingItems(remoteRef.current);
					setPending(null);
					setSaveError(result.error);
				}
			});
			writeChain.current = run.then(
				() => undefined,
				() => undefined,
			);
			await run;
			return savedOk;
		},
		[],
	);

	const addTexts = useCallback(
		async (texts: string[]) => {
			return await persist(
				(current) =>
					addShoppingTexts({
						items: current,
						texts,
						createId: () => crypto.randomUUID(),
					}),
				() => addTextsMutation({ householdId: HOUSEHOLD_ID, texts }),
			);
		},
		[addTextsMutation, persist],
	);

	const setChecked = useCallback(
		async ({ id, checked }: { id: string; checked: boolean }) => {
			await persist(
				(current) => setShoppingItemChecked({ items: current, id, checked }),
				() => setCheckedMutation({ householdId: HOUSEHOLD_ID, id, checked }),
			);
		},
		[persist, setCheckedMutation],
	);

	const editItem = useCallback(
		async ({ id, text }: { id: string; text: string }) => {
			await persist(
				(current) => editShoppingItem({ items: current, id, text }),
				() => editItemMutation({ householdId: HOUSEHOLD_ID, id, text }),
			);
		},
		[editItemMutation, persist],
	);

	const deleteItem = useCallback(
		async (id: string) => {
			await persist(
				(current) => deleteShoppingItem({ items: current, id }),
				() => deleteItemMutation({ householdId: HOUSEHOLD_ID, id }),
			);
		},
		[deleteItemMutation, persist],
	);

	const bumpCount = useCallback(
		async (id: string) => {
			await persist(
				(current) => bumpShoppingItemCount({ items: current, id }),
				() => bumpCountMutation({ householdId: HOUSEHOLD_ID, id }),
			);
		},
		[bumpCountMutation, persist],
	);

	const reorder = useCallback(
		async (orderedIds: string[]) => {
			await persist(
				(current) => reorderShoppingItems({ items: current, orderedIds }),
				() => reorderMutation({ householdId: HOUSEHOLD_ID, orderedIds }),
			);
		},
		[persist, reorderMutation],
	);

	const moveItem = useCallback(
		async ({ id, toIndex }: { id: string; toIndex: number }) => {
			await persist(
				(current) => {
					const item = current.find((entry) => entry.id === id);
					if (!item) {
						return current;
					}
					const section = current.filter(
						(entry) => entry.checked === item.checked,
					);
					const moved = moveShoppingItem({ items: section, id, toIndex });
					return reorderShoppingSection({
						items: current,
						checked: item.checked,
						orderedIds: moved.map((entry) => entry.id),
					});
				},
				(next) =>
					reorderMutation({
						householdId: HOUSEHOLD_ID,
						orderedIds: next.map((entry) => entry.id),
					}),
			);
		},
		[persist, reorderMutation],
	);

	const clearSaveError = useCallback(() => {
		setSaveError(null);
	}, []);

	return {
		items,
		saveError,
		clearSaveError,
		addTexts,
		setChecked,
		editItem,
		deleteItem,
		bumpCount,
		reorder,
		moveItem,
	};
}
