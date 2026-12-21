import { Plus } from "lucide-react";
import { Button } from "@/lib/components/button";
import { SHOPPING_LIST_LABELS } from "@/lib/constants";
import { ShoppingAddItemInput } from "./ShoppingAddItemInput";
import { useVisualViewportBottomInset } from "./useVisualViewportBottomInset";

interface ShoppingPhoneAddProps {
	open: boolean;
	onOpen: () => void;
	onClose: () => void;
	onAdd: (text: string) => void;
}

/**
 * Phone plus button and the add field that stays with the keyboard.
 */
export function ShoppingPhoneAdd({
	open,
	onOpen,
	onClose,
	onAdd,
}: ShoppingPhoneAddProps) {
	const keyboardInset = useVisualViewportBottomInset();

	if (!open) {
		return (
			<Button
				type="button"
				size="icon-lg"
				className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[100000] size-14 rounded-full [&_svg]:size-7"
				aria-label={SHOPPING_LIST_LABELS.addItem}
				onClick={onOpen}
			>
				<Plus />
			</Button>
		);
	}

	return (
		<div
			className="fixed inset-x-0 z-[100000] border-t border-border bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
			style={{ bottom: keyboardInset }}
		>
			<ShoppingAddItemInput autoFocus onAdd={onAdd} onDismiss={onClose} />
		</div>
	);
}
