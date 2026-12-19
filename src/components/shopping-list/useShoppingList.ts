import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { api } from "convex/_generated/api";
import { useMutation } from "convex/react";
import { useCallback, useState } from "react";
import { HOUSEHOLD_ID, SHOPPING_LIST_SAVE_ERROR } from "@/lib/constants";
import { tryCatchAsyncWithMessage } from "@/lib/fp";
import {
	addShoppingTexts,
	bumpShoppingItemCount,
	deleteShoppingItem,
	editShoppingItem,
	moveShoppingItem,
	reorderShoppingItems,
	setShoppingItemChecked,
	type ShoppingItem,
} from "@/lib/shoppingList";

/**
 * Household shopping list with immediate Convex writes and a pending overlay.
 *
 * @returns Items, list actions, and a user-facing save error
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
	if (pending && JSON.stringify(pending) === JSON.stringify(remoteItems)) {
		setPending(null);
	}
	const items =
		pending && JSON.stringify(pending) !== JSON.stringify(remoteItems)
			? pending
			: remoteItems;

	const persist = useCallback(
		async (next: ShoppingItem[], save: () => Promise<ShoppingItem[]>) => {
			setPending(next);
			const result = await tryCatchAsyncWithMessage(
				save,
				SHOPPING_LIST_SAVE_ERROR,
			);
			if (result.ok) {
				setSaveError(null);
				setPending(result.value);
			} else {
				setPending(null);
				setSaveError(result.error);
			}
		},
		[],
	);

	const addTexts = useCallback(
		async (texts: string[]) => {
			const next = addShoppingTexts({
				items,
				texts,
				createId: () => crypto.randomUUID(),
			});
			await persist(next, () =>
				addTextsMutation({ householdId: HOUSEHOLD_ID, texts }),
			);
		},
		[addTextsMutation, items, persist],
	);

	const setChecked = useCallback(
		async ({ id, checked }: { id: string; checked: boolean }) => {
			const next = setShoppingItemChecked({ items, id, checked });
			await persist(next, () =>
				setCheckedMutation({ householdId: HOUSEHOLD_ID, id, checked }),
			);
		},
		[items, persist, setCheckedMutation],
	);

	const editItem = useCallback(
		async ({ id, text }: { id: string; text: string }) => {
			const next = editShoppingItem({ items, id, text });
			await persist(next, () =>
				editItemMutation({ householdId: HOUSEHOLD_ID, id, text }),
			);
		},
		[editItemMutation, items, persist],
	);

	const deleteItem = useCallback(
		async (id: string) => {
			const next = deleteShoppingItem({ items, id });
			await persist(next, () =>
				deleteItemMutation({ householdId: HOUSEHOLD_ID, id }),
			);
		},
		[deleteItemMutation, items, persist],
	);

	const bumpCount = useCallback(
		async (id: string) => {
			const next = bumpShoppingItemCount({ items, id });
			await persist(next, () =>
				bumpCountMutation({ householdId: HOUSEHOLD_ID, id }),
			);
		},
		[bumpCountMutation, items, persist],
	);

	const reorder = useCallback(
		async (orderedIds: string[]) => {
			const next = reorderShoppingItems({ items, orderedIds });
			await persist(next, () =>
				reorderMutation({ householdId: HOUSEHOLD_ID, orderedIds }),
			);
		},
		[items, persist, reorderMutation],
	);

	const moveItem = useCallback(
		async ({ id, toIndex }: { id: string; toIndex: number }) => {
			const next = moveShoppingItem({ items, id, toIndex });
			await reorder(next.map((item) => item.id));
		},
		[items, reorder],
	);

	return {
		items,
		saveError,
		addTexts,
		setChecked,
		editItem,
		deleteItem,
		bumpCount,
		reorder,
		moveItem,
	};
}
