import { useEffect, useRef, useState } from "react";
import { Button } from "@/lib/components/button";
import { Input } from "@/lib/components/input";
import { SHOPPING_LIST_LABELS } from "@/lib/constants";
import { splitShoppingText } from "@/lib/shoppingList";

interface ShoppingAddItemInputProps {
	onAdd: (text: string) => void;
	autoFocus?: boolean;
}

/**
 * Typed or pasted add field for the shopping list.
 */
export function ShoppingAddItemInput({
	onAdd,
	autoFocus,
}: ShoppingAddItemInputProps) {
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
