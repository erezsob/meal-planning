import { Plus } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/lib/components/button";
import { Input } from "@/lib/components/input";
import {
	REDUCED_MOTION_MEDIA_QUERY,
	SHOPPING_INPUT_HISTORY_KEY,
	SHOPPING_LIST_LABELS,
	SHOPPING_ROW_MOTION_MS,
} from "@/lib/constants";
import {
	parseShoppingPiece,
	shoppingItemKey,
	splitShoppingText,
	type ShoppingItem,
} from "@/lib/shoppingList";
import { useNarrowScreen } from "../useNarrowScreen";
import { ShoppingBoughtSection } from "./ShoppingBoughtSection";
import { ShoppingListRow } from "./ShoppingListRow";
import { useShoppingList } from "./useShoppingList";
import {
	type ShoppingDragOrigin,
	useShoppingListDrag,
} from "./useShoppingListDrag";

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
	const [leavingKeys, setLeavingKeys] = useState<string[]>([]);
	const [enteringKeys, setEnteringKeys] = useState<string[]>([]);
	const leaveTimers = useRef<number[]>([]);
	const knownKeys = useRef<Set<string> | null>(null);
	const { draggingId, previewItems, registerRow, startDrag, rowDragStyle } =
		useShoppingListDrag({
			items,
			onReorder: (orderedIds) => {
				void reorder(orderedIds);
			},
		});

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

	useEffect(() => {
		const keys = items.map((item) => shoppingItemKey(item.name));
		if (knownKeys.current === null) {
			knownKeys.current = new Set(keys);
			return;
		}
		const added = keys.filter((key) => !knownKeys.current?.has(key));
		keys.forEach((key) => {
			knownKeys.current?.add(key);
		});
		if (added.length === 0) {
			return;
		}
		const motionMs = window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches
			? 0
			: SHOPPING_ROW_MOTION_MS;
		setEnteringKeys((current) => [...current, ...added]);
		const timer = window.setTimeout(() => {
			setEnteringKeys((current) =>
				current.filter((key) => !added.includes(key)),
			);
		}, motionMs);
		leaveTimers.current = [...leaveTimers.current, timer];
	}, [items]);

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

	const renderRows = (sectionItems: ShoppingItem[]) => (
		<ul className={draggingId ? "space-y-2 select-none" : "space-y-2"}>
			{sectionItems.map((item, index) => {
				const key = shoppingItemKey(item.name);
				const drag = rowDragStyle({
					id: item.id,
					index,
					checked: item.checked,
				});
				return (
					<ShoppingDragSlot
						key={key}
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
							isEntering={enteringKeys.includes(key)}
							isLeaving={leavingKeys.includes(key)}
							onRowNode={registerRow}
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
							onDragStart={startDrag}
						/>
					</ShoppingDragSlot>
				);
			})}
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
					<ShoppingBoughtSection count={bought.length}>
						{renderRows(bought)}
					</ShoppingBoughtSection>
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
