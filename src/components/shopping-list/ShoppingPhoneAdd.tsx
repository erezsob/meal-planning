import { Plus } from "lucide-react";
import { Button } from "@/lib/components/button";
import { SHOPPING_LIST_LABELS } from "@/lib/constants";
import { ShoppingAddItemInput } from "./ShoppingAddItemInput";

interface ShoppingPhoneAddProps {
	open: boolean;
	onOpen: () => void;
	onAdd: (text: string) => void;
}

/**
 * Phone plus button and the add field that Android back can close.
 */
export function ShoppingPhoneAdd({
	open,
	onOpen,
	onAdd,
}: ShoppingPhoneAddProps) {
	if (!open) {
		return (
			<Button
				type="button"
				size="icon-lg"
				className="fixed right-4 bottom-20 rounded-full"
				aria-label={SHOPPING_LIST_LABELS.addItem}
				onClick={onOpen}
			>
				<Plus />
			</Button>
		);
	}

	return (
		<div className="fixed inset-x-0 bottom-16 border-t border-border bg-background p-3">
			<ShoppingAddItemInput autoFocus onAdd={onAdd} />
		</div>
	);
}
