import {
	type KeyboardEvent,
	useCallback,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { tryCatchAsyncWithMessage } from "@/lib/fp";
import {
	nextPlanTableFieldId,
	type PlanTableMove,
	planTableFieldElement,
} from "./planTableSelection";

const ARROW_MOVE: Record<string, PlanTableMove> = {
	ArrowLeft: "left",
	ArrowRight: "right",
	ArrowUp: "up",
	ArrowDown: "down",
};

interface UsePlanTableSelectionArgs {
	fieldIds: readonly string[];
	columnCount: number;
	getValue: (fieldId: string) => string;
	onChange: (fieldId: string, value: string) => void;
}

/**
 * Spreadsheet-style selection for one desktop plan table.
 * Click and arrows select; typing, Enter, F2, and double-click stay with the field editor.
 */
export function usePlanTableSelection({
	fieldIds,
	columnCount,
	getValue,
	onChange,
}: UsePlanTableSelectionArgs) {
	const rootRef = useRef<HTMLDivElement | null>(null);
	const [selectedId, setSelectedId] = useState<string | null>(null);

	const focusField = useCallback((fieldId: string) => {
		const root = rootRef.current;
		if (!root) return;
		planTableFieldElement(root, fieldId)?.focus();
	}, []);

	const selectField = useCallback(
		(fieldId: string) => {
			setSelectedId(fieldId);
			focusField(fieldId);
		},
		[focusField],
	);

	useLayoutEffect(() => {
		if (!selectedId) return;
		const root = rootRef.current;
		if (!root) return;

		if (!fieldIds.includes(selectedId)) {
			const fallback = fieldIds[0];
			if (!fallback) {
				setSelectedId(null);
				return;
			}
			setSelectedId(fallback);
			focusField(fallback);
			return;
		}

		if (document.activeElement === document.body) {
			focusField(selectedId);
		}
	}, [fieldIds, focusField, selectedId]);

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (!selectedId) return;
		if (event.target instanceof HTMLTextAreaElement) return;

		const arrowMove = ARROW_MOVE[event.key];
		if (arrowMove) {
			event.preventDefault();
			selectField(
				nextPlanTableFieldId({
					fieldIds,
					selectedId,
					columnCount,
					move: arrowMove,
				}),
			);
			return;
		}

		if (event.key === "Tab") {
			event.preventDefault();
			selectField(
				nextPlanTableFieldId({
					fieldIds,
					selectedId,
					columnCount,
					move: event.shiftKey ? "previous" : "next",
				}),
			);
			return;
		}

		if (event.key === "Delete" || event.key === "Backspace") {
			event.preventDefault();
			onChange(selectedId, "");
			return;
		}

		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c") {
			event.preventDefault();
			void tryCatchAsyncWithMessage(
				() => navigator.clipboard.writeText(getValue(selectedId)),
				"Could not copy",
			);
			return;
		}

		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "v") {
			event.preventDefault();
			void tryCatchAsyncWithMessage(
				() => navigator.clipboard.readText(),
				"Could not paste",
			).then((result) => {
				if (result.ok) onChange(selectedId, result.value);
			});
		}
	};

	return {
		rootRef,
		selectedId,
		selectField,
		onKeyDown,
	};
}
