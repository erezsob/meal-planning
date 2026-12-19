import { WEEK_PLAN_FIELD_ATTR } from "@/lib/constants";

export type PlanTableMove =
	| "left"
	| "right"
	| "up"
	| "down"
	| "next"
	| "previous";

/**
 * Next field id after an arrow or Tab move. Stays put at the table edge.
 */
export function nextPlanTableFieldId({
	fieldIds,
	selectedId,
	columnCount,
	move,
}: {
	fieldIds: readonly string[];
	selectedId: string;
	columnCount: number;
	move: PlanTableMove;
}): string {
	const index = fieldIds.indexOf(selectedId);
	if (index < 0) return selectedId;

	const column = index % columnCount;
	const nextIndex = {
		left: column > 0 ? index - 1 : index,
		right: column < columnCount - 1 ? index + 1 : index,
		up: index - columnCount,
		down: index + columnCount,
		next: index + 1,
		previous: index - 1,
	}[move];

	return fieldIds[nextIndex] ?? selectedId;
}

/** Printable key that should start editing a selected field, or null */
export function planTableTypedKey(event: {
	key: string;
	metaKey: boolean;
	ctrlKey: boolean;
	altKey: boolean;
	isComposing: boolean;
}): string | null {
	if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) {
		return null;
	}
	return event.key.length === 1 ? event.key : null;
}

/** Field node for a desktop plan table id, if it is still mounted */
export function planTableFieldElement(
	root: HTMLElement,
	fieldId: string,
): HTMLElement | null {
	return root.querySelector<HTMLElement>(
		`[${WEEK_PLAN_FIELD_ATTR}="${CSS.escape(fieldId)}"]`,
	);
}
