import { useState } from "react";
import { Button } from "@/lib/components/button";
import { Checkbox } from "@/lib/components/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/lib/components/dialog";
import { SHOPPING_LIST_LABELS } from "@/lib/constants";
import {
	buildAddToListConfirmation,
	confirmationRowAddText,
	findShoppingItemByName,
	type GrocerySource,
	grocerySourcesHaveItems,
	shoppingItemDisplay,
} from "@/lib/shoppingList";
import { useShoppingList } from "../shopping-list/useShoppingList";

interface AddToListButtonProps {
	sources: GrocerySource[];
}

/**
 * Copy one week-plan section's grocery text onto the shopping list after review.
 */
export function AddToListButton({ sources }: AddToListButtonProps) {
	const { items, saveError, clearSaveError, addTexts } = useShoppingList();
	const [open, setOpen] = useState(false);
	const [checkedByName, setCheckedByName] = useState<Record<string, boolean>>(
		{},
	);
	const rows = buildAddToListConfirmation({ sources, items });
	const enabled = grocerySourcesHaveItems(sources);

	const openDialog = () => {
		setCheckedByName(Object.fromEntries(rows.map((row) => [row.name, true])));
		clearSaveError();
		setOpen(true);
	};

	const confirm = async () => {
		const texts = rows
			.filter((row) => checkedByName[row.name] !== false)
			.map(confirmationRowAddText);
		const saved = await addTexts(texts);
		if (saved) {
			setOpen(false);
		}
	};

	return (
		<>
			<Button
				type="button"
				variant="outline"
				size="sm"
				disabled={!enabled}
				onClick={openDialog}
			>
				{SHOPPING_LIST_LABELS.addToList}
			</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>{SHOPPING_LIST_LABELS.addToList}</DialogTitle>
						<DialogDescription>
							Review grocery items before copying them to the shopping list.
						</DialogDescription>
					</DialogHeader>
					<ul className="space-y-3">
						{rows.map((row) => {
							const label =
								row.count > 1 ? `${row.name} x ${row.count}` : row.name;
							const existing = findShoppingItemByName(items, row.name);
							return (
								<li key={row.name} className="flex items-start gap-2">
									<Checkbox
										checked={checkedByName[row.name] !== false}
										aria-label={label}
										onCheckedChange={(value) =>
											setCheckedByName((prev) => ({
												...prev,
												[row.name]: value === true,
											}))
										}
									/>
									<div>
										<p>{label}</p>
										<p className="text-sm text-muted-foreground">
											{row.sourceLabels.join(", ")}
										</p>
										{row.alreadyOnList && existing ? (
											<p className="text-sm text-muted-foreground">
												Already on the list as {shoppingItemDisplay(existing)}.
												Confirming will make the count {row.nextCount}.
											</p>
										) : null}
									</div>
								</li>
							);
						})}
					</ul>
					{saveError ? (
						<p className="text-sm text-destructive" role="alert">
							{saveError}
						</p>
					) : null}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setOpen(false)}
						>
							{SHOPPING_LIST_LABELS.cancel}
						</Button>
						<Button type="button" onClick={() => void confirm()}>
							{SHOPPING_LIST_LABELS.confirmAdd}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
