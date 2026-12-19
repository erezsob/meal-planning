/** Measured shopping row used to place a drag */
export type ShoppingDragRowBox = {
	id: string;
	top: number;
	height: number;
};

/** Keep a dragged row inside its section */
export function shoppingDragClampOffset({
	offsetY,
	fromIndex,
	rows,
}: {
	offsetY: number;
	fromIndex: number;
	rows: ShoppingDragRowBox[];
}): number {
	const dragged = rows[fromIndex];
	const first = rows[0];
	const last = rows[rows.length - 1];
	if (!dragged || !first || !last) {
		return offsetY;
	}
	const minOffset = first.top - dragged.top;
	const maxOffset = last.top + last.height - (dragged.top + dragged.height);
	return Math.min(maxOffset, Math.max(minOffset, offsetY));
}

/**
 * Vertical shift that opens a gap for the dragged row.
 * Neighbors move once the drop target changes, so they do not slide
 * through the row that is following the pointer.
 */
export function shoppingDragShiftY({
	index,
	fromIndex,
	toIndex,
	slot,
}: {
	index: number;
	fromIndex: number;
	toIndex: number;
	slot: number;
}): number {
	if (index === fromIndex) {
		return 0;
	}
	if (fromIndex < toIndex && index > fromIndex && index <= toIndex) {
		return -slot;
	}
	if (fromIndex > toIndex && index >= toIndex && index < fromIndex) {
		return slot;
	}
	return 0;
}

/**
 * Drop index for a drag offset.
 * The row changes place once the drag has moved halfway into the next slot.
 */
export function shoppingDragIndexFromOffset({
	fromIndex,
	offsetY,
	slot,
	count,
}: {
	fromIndex: number;
	offsetY: number;
	slot: number;
	count: number;
}): number {
	if (slot <= 0 || count <= 0) {
		return fromIndex;
	}
	const nextIndex = fromIndex + Math.round(offsetY / slot);
	return Math.min(count - 1, Math.max(0, nextIndex));
}

/**
 * Distance from one row top to the next, including the list gap.
 * A single row uses its own height.
 */
export function shoppingDragSlot(rows: ShoppingDragRowBox[]): number {
	const first = rows[0];
	const second = rows[1];
	if (!first) {
		return 0;
	}
	if (!second) {
		return first.height;
	}
	return second.top - first.top;
}
