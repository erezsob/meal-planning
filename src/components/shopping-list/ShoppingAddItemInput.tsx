import { ArrowUp } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/lib/components/button";
import { Input } from "@/lib/components/input";
import { SHOPPING_LIST_LABELS } from "@/lib/constants";
import { splitShoppingText } from "@/lib/shoppingList";

interface ShoppingAddItemInputProps {
	onAdd: (text: string) => void;
	autoFocus?: boolean;
	/** Called when the field loses focus to something outside the form */
	onDismiss?: () => void;
}

/**
 * Typed or pasted add field for the shopping list.
 */
export function ShoppingAddItemInput({
	onAdd,
	autoFocus,
	onDismiss,
}: ShoppingAddItemInputProps) {
	const [value, setValue] = useState("");
	const inputRef = useRef<HTMLInputElement>(null);

	const keepInputFocus = () => {
		inputRef.current?.focus();
	};

	const submit = () => {
		if (splitShoppingText(value).length === 0) {
			keepInputFocus();
			return;
		}
		onAdd(value);
		setValue("");
		keepInputFocus();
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
				autoFocus={autoFocus}
				value={value}
				onChange={(event) => setValue(event.target.value)}
				onBlur={(event) => {
					const next = event.relatedTarget;
					if (
						next instanceof Node &&
						event.currentTarget.form?.contains(next)
					) {
						return;
					}
					onDismiss?.();
				}}
			/>
			<Button
				type="submit"
				size="icon"
				aria-label={SHOPPING_LIST_LABELS.addItem}
				onMouseDown={(event) => {
					event.preventDefault();
				}}
				onPointerDown={(event) => {
					event.preventDefault();
				}}
			>
				<ArrowUp />
			</Button>
		</form>
	);
}
