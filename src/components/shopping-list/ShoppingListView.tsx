import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/lib/components/button";
import { Input } from "@/lib/components/input";
import {
	REDUCED_MOTION_MEDIA_QUERY,
	SHOPPING_INPUT_HISTORY_KEY,
	SHOPPING_LIST_LABELS,
	SHOPPING_ROW_MOTION_MS,
} from "@/lib/constants";
import {
	moveShoppingItem,
	parseShoppingPiece,
	reorderShoppingSection,
	shoppingItemKey,
	splitShoppingText,
	type ShoppingItem,
} from "@/lib/shoppingList";
import { useNarrowScreen } from "../useNarrowScreen";
import { ShoppingListRow } from "./ShoppingListRow";
import { useShoppingList } from "./useShoppingList";

function AddItemInput({
	onAdd,
	autoFocus,
}: {
	onAdd: (text: string) => void;
	autoFocus?: boolean;
}) {
	const [value, setValue] = useState("");
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (autoFocus) {
			inputRef.current?.focus();
		}
	}, [autoFocus]);

	const submit = () => {
		if (splitShoppingText(value).length === 0) {
			return;
		}
		onAdd(value);
		setValue("");
	};

	return (
		<form
			className="flex gap-2"
			onSubmit={(event) => {
				event.preventDefault();
				submit();
			}}
		>
			<Input
				ref={inputRef}
				aria-label={SHOPPING_LIST_LABELS.addItem}
				value={value}
				onChange={(event) => setValue(event.target.value)}
			/>
			<Button type="submit">{SHOPPING_LIST_LABELS.addItem}</Button>
		</form>
	);
}

/**
 * Household shopping list — type, check, edit, reorder, and delete items.
 */
export function ShoppingListView() {
	const narrow = useNarrowScreen();
	const {
		items,
		saveError,
		addTexts,
		setChecked,
		editItem,
		deleteItem,
		bumpCount,
		reorder,
		moveItem,
	} = useShoppingList();
	const [phoneInputOpen, setPhoneInputOpen] = useState(false);
	const [draggingId, setDraggingId] = useState<string | null>(null);
	const [dropTargetId, setDropTargetId] = useState<string | null>(null);
	const [previewItems, setPreviewItems] = useState<ShoppingItem[] | null>(null);
	const [leavingKeys, setLeavingKeys] = useState<string[]>([]);
	const dragId = useRef<string | null>(null);
	const dragOverId = useRef<string | null>(null);
	const previewRef = useRef<ShoppingItem[] | null>(null);
	const leaveTimers = useRef<number[]>([]);

	const listItems = previewItems ?? items;
	const unfinished = listItems.filter(
		(item) => !item.checked || leavingKeys.includes(shoppingItemKey(item.name)),
	);
	const bought = listItems.filter(
		(item) => item.checked && !leavingKeys.includes(shoppingItemKey(item.name)),
	);

	useEffect(() => {
		return () => {
			leaveTimers.current.forEach((timer) => {
				window.clearTimeout(timer);
			});
		};
	}, []);

	const startLeaving = (name: string) => {
		const key = shoppingItemKey(name);
		const motionMs = window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches
			? 0
			: SHOPPING_ROW_MOTION_MS;
		setLeavingKeys((keys) => (keys.includes(key) ? keys : [...keys, key]));
		const timer = window.setTimeout(() => {
			setLeavingKeys((keys) => keys.filter((entry) => entry !== key));
		}, motionMs);
		leaveTimers.current = [...leaveTimers.current, timer];
	};

	const stopLeaving = (name: string) => {
		const key = shoppingItemKey(name);
		setLeavingKeys((keys) => keys.filter((entry) => entry !== key));
	};

	const addTyped = (text: string) => {
		splitShoppingText(text).forEach((piece) => {
			stopLeaving(parseShoppingPiece(piece).name);
		});
		void addTexts([text]);
	};

	const openPhoneInput = () => {
		setPhoneInputOpen(true);
		window.history.pushState({ [SHOPPING_INPUT_HISTORY_KEY]: true }, "");
	};

	const closePhoneInput = () => {
		setPhoneInputOpen(false);
		if (window.history.state?.[SHOPPING_INPUT_HISTORY_KEY]) {
			window.history.back();
		}
	};

	useEffect(() => {
		const onPopState = () => {
			setPhoneInputOpen(false);
		};
		window.addEventListener("popstate", onPopState);
		return () => window.removeEventListener("popstate", onPopState);
	}, []);

	const clearDrag = () => {
		dragId.current = null;
		dragOverId.current = null;
		previewRef.current = null;
		setPreviewItems(null);
		setDraggingId(null);
		setDropTargetId(null);
	};

	const finishDrag = () => {
		const next = previewRef.current;
		clearDrag();
		if (!next) {
			return;
		}
		const nextIds = next.map((item) => item.id);
		const currentIds = items.map((item) => item.id);
		if (JSON.stringify(nextIds) === JSON.stringify(currentIds)) {
			return;
		}
		void reorder(nextIds);
	};

	useEffect(() => {
		if (!draggingId) {
			return;
		}
		const onPointerUp = () => {
			finishDrag();
		};
		window.addEventListener("pointerup", onPointerUp);
		window.addEventListener("pointercancel", onPointerUp);
		return () => {
			window.removeEventListener("pointerup", onPointerUp);
			window.removeEventListener("pointercancel", onPointerUp);
		};
	}, [draggingId]);

	const renderRows = (sectionItems: ShoppingItem[]) => (
		<ul className="space-y-2">
			{sectionItems.map((item, index) => (
				<ShoppingListRow
					key={shoppingItemKey(item.name)}
					item={item}
					index={index}
					narrow={narrow}
					isDragging={draggingId === item.id}
					isDropTarget={dropTargetId === item.id && draggingId !== item.id}
					isLeaving={leavingKeys.includes(shoppingItemKey(item.name))}
					onCheckedChange={(checked) => {
						if (checked) {
							startLeaving(item.name);
						} else {
							stopLeaving(item.name);
						}
						void setChecked({ id: item.id, checked });
					}}
					onEdit={(text) => void editItem({ id: item.id, text })}
					onDelete={() => void deleteItem(item.id)}
					onBumpCount={() => void bumpCount(item.id)}
					onMove={(toIndex) => void moveItem({ id: item.id, toIndex })}
					onDragStart={(id) => {
						dragId.current = id;
						previewRef.current = items;
						setPreviewItems(items);
						setDraggingId(id);
						setDropTargetId(id);
					}}
					onDragOver={(id) => {
						const fromId = dragId.current;
						if (!fromId || id === fromId) {
							return;
						}
						dragOverId.current = id;
						setDropTargetId(id);
						const current = previewRef.current ?? items;
						const fromItem = current.find((item) => item.id === fromId);
						const toItem = current.find((item) => item.id === id);
						if (!fromItem || !toItem || fromItem.checked !== toItem.checked) {
							return;
						}
						const section = current.filter(
							(item) => item.checked === fromItem.checked,
						);
						const toIndex = section.findIndex((item) => item.id === id);
						if (toIndex === -1) {
							return;
						}
						const moved = moveShoppingItem({
							items: section,
							id: fromId,
							toIndex,
						});
						const next = reorderShoppingSection({
							items: current,
							checked: fromItem.checked,
							orderedIds: moved.map((item) => item.id),
						});
						previewRef.current = next;
						setPreviewItems(next);
					}}
					onDrop={finishDrag}
				/>
			))}
		</ul>
	);

	return (
		<div className="space-y-4 pb-24">
			<h1 className="text-2xl font-bold text-foreground">
				{SHOPPING_LIST_LABELS.shoppingList}
			</h1>

			{saveError ? (
				<p className="text-sm text-destructive" role="alert">
					{saveError}
				</p>
			) : null}

			{narrow ? null : <AddItemInput onAdd={addTyped} />}

			<div
				className="min-h-48"
				onClick={() => {
					if (narrow && phoneInputOpen) {
						closePhoneInput();
					}
				}}
				onKeyDown={() => undefined}
				role="presentation"
			>
				{renderRows(unfinished)}

				{bought.length > 0 ? (
					<details className="mt-4 animate-in fade-in-0 duration-200 rounded-md border border-border motion-reduce:animate-none">
						<summary className="cursor-pointer px-3 py-2 text-sm font-medium text-foreground">
							{SHOPPING_LIST_LABELS.bought} ({bought.length})
						</summary>
						<div className="px-2 pb-2">{renderRows(bought)}</div>
					</details>
				) : null}
			</div>

			{narrow && !phoneInputOpen ? (
				<Button
					type="button"
					size="icon-lg"
					className="fixed right-4 bottom-20 rounded-full"
					aria-label={SHOPPING_LIST_LABELS.addItem}
					onClick={openPhoneInput}
				>
					<Plus />
				</Button>
			) : null}

			{narrow && phoneInputOpen ? (
				<div className="fixed inset-x-0 bottom-16 border-t border-border bg-background p-3">
					<AddItemInput autoFocus onAdd={addTyped} />
				</div>
			) : null}
		</div>
	);
}

/** Loading placeholder for the shopping list route */
export function ShoppingListViewSkeleton() {
	return (
		<div className="space-y-4">
			<div className="h-8 w-40 animate-pulse rounded bg-muted" />
			<div className="h-9 w-full animate-pulse rounded bg-muted" />
			<div className="space-y-2">
				{["shop-sk-1", "shop-sk-2", "shop-sk-3"].map((key) => (
					<div key={key} className="h-12 animate-pulse rounded-lg bg-muted" />
				))}
			</div>
		</div>
	);
}
