import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { api } from "convex/_generated/api";
import { useMutation } from "convex/react";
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
import {
	HOUSEHOLD_ID,
	SHOPPING_LIST_LABELS,
	SHOPPING_LIST_SAVE_ERROR,
} from "@/lib/constants";
import { tryCatchAsyncWithMessage } from "@/lib/fp";
import {
	buildAddToListConfirmation,
	confirmationRowAddText,
	type GrocerySource,
	grocerySourcesHaveItems,
	shoppingItemDisplay,
} from "@/lib/shoppingList";

interface AddToListButtonProps {
	sources: GrocerySource[];
}

/**
 * Copy one week-plan section's grocery text onto the shopping list after review.
 */
export function AddToListButton({ sources }: AddToListButtonProps) {
	const { data: items } = useSuspenseQuery(
		convexQuery(api.shoppingList.get, { householdId: HOUSEHOLD_ID }),
	);
	const addTexts = useMutation(api.shoppingList.addTexts);
	const [open, setOpen] = useState(false);
	const [checkedByName, setCheckedByName] = useState<Record<string, boolean>>(
		{},
	);
	const [error, setError] = useState<string | null>(null);
	const rows = buildAddToListConfirmation({ sources, items });
	const enabled = grocerySourcesHaveItems(sources);

	const openDialog = () => {
		setCheckedByName(Object.fromEntries(rows.map((row) => [row.name, true])));
		setError(null);
		setOpen(true);
	};

	const confirm = async () => {
		const texts = rows
			.filter((row) => checkedByName[row.name] !== false)
			.map(confirmationRowAddText);
		const result = await tryCatchAsyncWithMessage(
			() => addTexts({ householdId: HOUSEHOLD_ID, texts }),
			SHOPPING_LIST_SAVE_ERROR,
		);
		if (result.ok) {
			setOpen(false);
			return;
		}
		setError(result.error);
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
							const existing = items.find(
								(item) => item.name.toLowerCase() === row.name.toLowerCase(),
							);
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
					{error ? (
						<p className="text-sm text-destructive" role="alert">
							{error}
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
