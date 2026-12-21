import { useEffect, useRef, useState } from "react";
import { SHOPPING_INPUT_HISTORY_KEY } from "@/lib/constants";
import { isKeyboardInsetOpen } from "@/lib/visualViewport";
import { useVisualViewportBottomInset } from "./useVisualViewportBottomInset";

/**
 * Phone add input and the history entry that lets Android back close it
 * without leaving the shopping list. The field also closes when the
 * keyboard hides, so it never stays on screen without the keyboard.
 *
 * @returns Whether the input is open, plus open and close actions
 */
export function useShoppingPhoneAdd() {
	const [phoneInputOpen, setPhoneInputOpen] = useState(false);
	const openRef = useRef(false);
	const keyboardWasOpen = useRef(false);
	const closePhoneInputRef = useRef<() => void>(() => undefined);
	const inset = useVisualViewportBottomInset();

	const closePhoneInput = () => {
		if (!openRef.current) {
			setPhoneInputOpen(false);
			return;
		}
		openRef.current = false;
		keyboardWasOpen.current = false;
		setPhoneInputOpen(false);
		if (window.history.state?.[SHOPPING_INPUT_HISTORY_KEY]) {
			window.history.back();
		}
	};
	closePhoneInputRef.current = closePhoneInput;

	const openPhoneInput = () => {
		openRef.current = true;
		keyboardWasOpen.current = false;
		setPhoneInputOpen(true);
		window.history.pushState({ [SHOPPING_INPUT_HISTORY_KEY]: true }, "");
	};

	useEffect(() => {
		const onPopState = () => {
			openRef.current = false;
			keyboardWasOpen.current = false;
			setPhoneInputOpen(false);
		};
		window.addEventListener("popstate", onPopState);
		return () => window.removeEventListener("popstate", onPopState);
	}, []);

	useEffect(() => {
		if (!phoneInputOpen) {
			keyboardWasOpen.current = false;
			return;
		}
		if (isKeyboardInsetOpen(inset)) {
			keyboardWasOpen.current = true;
			return;
		}
		if (keyboardWasOpen.current) {
			closePhoneInputRef.current();
		}
	}, [inset, phoneInputOpen]);

	return { phoneInputOpen, openPhoneInput, closePhoneInput };
}
