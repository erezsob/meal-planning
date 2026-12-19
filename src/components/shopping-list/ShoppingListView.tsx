import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/lib/components/button";
import { Input } from "@/lib/components/input";
import {
	SHOPPING_INPUT_HISTORY_KEY,
	SHOPPING_LIST_LABELS,
} from "@/lib/constants";
import { splitShoppingText, type ShoppingItem } from "@/lib/shoppingList";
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
	const [boughtOpen, setBoughtOpen] = useState(false);
	const dragId = useRef<string | null>(null);
	const dragOverId = useRef<string | null>(null);

	const unfinished = items.filter((item) => !item.checked);
	const bought = items.filter((item) => item.checked);
	const visibleItems = narrow
		? [...unfinished, ...(boughtOpen ? bought : [])]
		: items;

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

	const finishDrag = () => {
		const fromId = dragId.current;
		const toId = dragOverId.current;
		dragId.current = null;
		dragOverId.current = null;
		if (!fromId || !toId || fromId === toId) {
			return;
		}
		const ids = items.map((item) => item.id);
		const fromIndex = ids.indexOf(fromId);
		const toIndex = ids.indexOf(toId);
		if (fromIndex === -1 || toIndex === -1) {
			return;
		}
		const next = ids.filter((id) => id !== fromId);
		void reorder([...next.slice(0, toIndex), fromId, ...next.slice(toIndex)]);
	};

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

			{narrow ? null : <AddItemInput onAdd={(text) => void addTexts([text])} />}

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
				<ul className="space-y-2">
					{visibleItems.map((item: ShoppingItem) => {
						const index = items.findIndex((entry) => entry.id === item.id);
						return (
							<ShoppingListRow
								key={item.id}
								item={item}
								index={index}
								narrow={narrow}
								onCheckedChange={(checked) =>
									void setChecked({ id: item.id, checked })
								}
								onEdit={(text) => void editItem({ id: item.id, text })}
								onDelete={() => void deleteItem(item.id)}
								onBumpCount={() => void bumpCount(item.id)}
								onMove={(toIndex) => void moveItem({ id: item.id, toIndex })}
								onDragStart={(id) => {
									dragId.current = id;
								}}
								onDragOver={(id) => {
									dragOverId.current = id;
								}}
								onDrop={finishDrag}
							/>
						);
					})}
				</ul>

				{narrow && bought.length > 0 ? (
					<div className="mt-4">
						<Button
							type="button"
							variant="ghost"
							onClick={(event) => {
								event.stopPropagation();
								setBoughtOpen((open) => !open);
							}}
						>
							{SHOPPING_LIST_LABELS.bought} ({bought.length})
						</Button>
					</div>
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
					<AddItemInput autoFocus onAdd={(text) => void addTexts([text])} />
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
