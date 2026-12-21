import { useEffect, useRef, useState } from "react";
import { SHOPPING_INPUT_HISTORY_KEY } from "@/lib/constants";
import {
	isKeyboardInsetOpen,
	visualViewportHeightShrink,
} from "@/lib/visualViewport";
import { useVisualViewportHeight } from "./useVisualViewportBottomInset";

/**
 * Phone add input and the history entry that lets Android back close it
 * without leaving the shopping list. The field also closes when the
 * keyboard height restores, including when native back hides the keyboard
 * without a blur, so the input never stays on screen without the keyboard.
 *
 * @returns Whether the input is open, plus open and close actions
 */
export function useShoppingPhoneAdd() {
	const [phoneInputOpen, setPhoneInputOpen] = useState(false);
	const openRef = useRef(false);
	const keyboardWasOpen = useRef(false);
	const closedViewportHeight = useRef(0);
	const closePhoneInputRef = useRef<() => void>(() => undefined);
	const viewportHeight = useVisualViewportHeight();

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
		closedViewportHeight.current = viewportHeight;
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
			closedViewportHeight.current = viewportHeight;
			return;
		}
		const keyboardOpen = isKeyboardInsetOpen(
			visualViewportHeightShrink(closedViewportHeight.current, viewportHeight),
		);
		if (keyboardOpen) {
			keyboardWasOpen.current = true;
			return;
		}
		if (keyboardWasOpen.current) {
			closePhoneInputRef.current();
		}
	}, [viewportHeight, phoneInputOpen]);

	return { phoneInputOpen, openPhoneInput, closePhoneInput };
}
