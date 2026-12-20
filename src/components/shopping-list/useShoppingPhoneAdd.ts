import { useEffect, useState } from "react";
import { SHOPPING_INPUT_HISTORY_KEY } from "@/lib/constants";

/**
 * Phone add input and the history entry that lets Android back close it
 * without leaving the shopping list.
 *
 * @returns Whether the input is open, plus open and close actions
 */
export function useShoppingPhoneAdd() {
	const [phoneInputOpen, setPhoneInputOpen] = useState(false);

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

	return { phoneInputOpen, openPhoneInput, closePhoneInput };
}
