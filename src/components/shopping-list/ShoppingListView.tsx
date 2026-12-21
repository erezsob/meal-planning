import type { ReactNode } from "react";
import { SHOPPING_LIST_LABELS } from "@/lib/constants";
import {
	parseShoppingPiece,
	splitShoppingText,
	type ShoppingItem,
} from "@/lib/shoppingList";
import { cn } from "@/lib/utils";
import { useNarrowScreen } from "../useNarrowScreen";
import { ShoppingAddItemInput } from "./ShoppingAddItemInput";
import { ShoppingBoughtSection } from "./ShoppingBoughtSection";
import { ShoppingListRow } from "./ShoppingListRow";
import { ShoppingPhoneAdd } from "./ShoppingPhoneAdd";
import { useShoppingList } from "./useShoppingList";
import {
	type ShoppingDragOrigin,
	useShoppingListDrag,
} from "./useShoppingListDrag";
import { useShoppingPhoneAdd } from "./useShoppingPhoneAdd";
import { useShoppingRowMotion } from "./useShoppingRowMotion";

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
	const { phoneInputOpen, openPhoneInput, closePhoneInput } =
		useShoppingPhoneAdd();
	const phonePad = narrow && "pb-20";
	const {
		leavingIds,
		enteringIds,
		startLeaving,
		stopLeaving,
		stopLeavingForName,
	} = useShoppingRowMotion(items);
	const { draggingId, previewItems, registerRow, startDrag, rowDragStyle } =
		useShoppingListDrag({
			items,
			onReorder: (orderedIds) => {
				void reorder(orderedIds);
			},
		});

	const listItems = previewItems ?? items;
	const unfinished = listItems.filter(
		(item) => !item.checked || leavingIds.includes(item.id),
	);
	const bought = listItems.filter(
		(item) => item.checked && !leavingIds.includes(item.id),
	);

	const addTyped = (text: string) => {
		splitShoppingText(text).forEach((piece) => {
			stopLeavingForName(parseShoppingPiece(piece).name);
		});
		void addTexts([text]);
	};

	const renderRows = (sectionItems: ShoppingItem[]) => (
		<ul className={draggingId ? "space-y-2 select-none" : "space-y-2"}>
			{sectionItems.map((item, index) => {
				const drag = rowDragStyle({
					id: item.id,
					index,
					checked: item.checked,
				});
				return (
					<ShoppingDragSlot
						key={item.id}
						origin={drag.isDragging ? drag.origin : null}
					>
						<ShoppingListRow
							item={item}
							index={index}
							narrow={narrow}
							translateY={drag.translateY}
							isDragging={drag.isDragging}
							animateShift={draggingId !== null}
							dragOrigin={drag.origin}
							isEntering={enteringIds.includes(item.id)}
							isLeaving={leavingIds.includes(item.id)}
							onRowNode={registerRow}
							onCheckedChange={(checked) => {
								if (checked) {
									startLeaving(item.id);
								} else {
									stopLeaving(item.id);
								}
								void setChecked({ id: item.id, checked });
							}}
							onEdit={(text) => void editItem({ id: item.id, text })}
							onDelete={() => void deleteItem(item.id)}
							onBumpCount={() => void bumpCount(item.id)}
							onMove={(toIndex) => void moveItem({ id: item.id, toIndex })}
							onDragStart={startDrag}
						/>
					</ShoppingDragSlot>
				);
			})}
		</ul>
	);

	return (
		<div className={cn("space-y-4", phonePad)}>
			<h1 className="text-2xl font-bold text-foreground">
				{SHOPPING_LIST_LABELS.shoppingList}
			</h1>

			{saveError ? (
				<p className="text-sm text-destructive" role="alert">
					{saveError}
				</p>
			) : null}

			{narrow ? null : <ShoppingAddItemInput onAdd={addTyped} />}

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
					<ShoppingBoughtSection count={bought.length}>
						{renderRows(bought)}
					</ShoppingBoughtSection>
				) : null}
			</div>

			{narrow ? (
				<ShoppingPhoneAdd
					open={phoneInputOpen}
					onOpen={openPhoneInput}
					onClose={closePhoneInput}
					onAdd={addTyped}
				/>
			) : null}
		</div>
	);
}

/** Holds the dragged row's place in the list while the row follows the pointer */
function ShoppingDragSlot({
	origin,
	children,
}: {
	origin: ShoppingDragOrigin | null;
	children: ReactNode;
}) {
	return (
		<>
			{origin ? (
				<li
					aria-hidden
					className="rounded-md border border-dashed border-border bg-muted/40"
					style={{ height: origin.height }}
				/>
			) : null}
			{children}
		</>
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
