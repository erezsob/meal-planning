import { useCallback, useEffect, useRef, useState } from "react";
import {
	moveShoppingItem,
	reorderShoppingSection,
	type ShoppingItem,
} from "@/lib/shoppingList";
import {
	shoppingDragClampOffset,
	shoppingDragIndexFromOffset,
	shoppingDragShiftY,
	shoppingDragSlot,
	type ShoppingDragRowBox,
} from "@/lib/shoppingListDrag";

/** Viewport box of the row when the drag started */
export type ShoppingDragOrigin = {
	top: number;
	left: number;
	width: number;
	height: number;
};

type DragSession = {
	id: string;
	startY: number;
	fromIndex: number;
	checked: boolean;
	rows: ShoppingDragRowBox[];
	origin: ShoppingDragOrigin;
	slot: number;
	offsetY: number;
	overIndex: number;
};

/**
 * Pointer drag for one shopping-list section.
 * The dragged row follows the pointer and the other rows shift to open a gap.
 */
export function useShoppingListDrag({
	items,
	onReorder,
}: {
	items: ShoppingItem[];
	onReorder: (orderedIds: string[]) => void;
}) {
	const [draggingId, setDraggingId] = useState<string | null>(null);
	const [offsetY, setOffsetY] = useState(0);
	const [overIndex, setOverIndex] = useState<number | null>(null);
	const [previewItems, setPreviewItems] = useState<ShoppingItem[] | null>(null);
	const sessionRef = useRef<DragSession | null>(null);
	const itemsRef = useRef(items);
	itemsRef.current = items;
	const rowNodes = useRef(new Map<string, HTMLElement>());

	const registerRow = useCallback((id: string, node: HTMLElement | null) => {
		if (node) {
			rowNodes.current.set(id, node);
			return;
		}
		rowNodes.current.delete(id);
	}, []);

	const clearDrag = () => {
		sessionRef.current = null;
		setDraggingId(null);
		setOffsetY(0);
		setOverIndex(null);
	};

	const finishDrag = () => {
		const session = sessionRef.current;
		clearDrag();
		if (!session || session.overIndex === session.fromIndex) {
			return;
		}
		const current = itemsRef.current;
		const section = current.filter((item) => item.checked === session.checked);
		const moved = moveShoppingItem({
			items: section,
			id: session.id,
			toIndex: session.overIndex,
		});
		const next = reorderShoppingSection({
			items: current,
			checked: session.checked,
			orderedIds: moved.map((item) => item.id),
		});
		setPreviewItems(next);
		onReorder(next.map((item) => item.id));
	};

	const startDrag = ({ id, clientY }: { id: string; clientY: number }) => {
		const current = itemsRef.current;
		const item = current.find((entry) => entry.id === id);
		if (!item) {
			return;
		}
		const section = current.filter((entry) => entry.checked === item.checked);
		const rows = section.flatMap((entry) => {
			const node = rowNodes.current.get(entry.id);
			if (!node) {
				return [];
			}
			const rect = node.getBoundingClientRect();
			return [{ id: entry.id, top: rect.top, height: rect.height }];
		});
		const fromIndex = section.findIndex((entry) => entry.id === id);
		const draggedNode = rowNodes.current.get(id);
		if (fromIndex === -1 || rows.length !== section.length || !draggedNode) {
			return;
		}
		const draggedRect = draggedNode.getBoundingClientRect();
		sessionRef.current = {
			id,
			startY: clientY,
			fromIndex,
			checked: item.checked,
			rows,
			origin: {
				top: draggedRect.top,
				left: draggedRect.left,
				width: draggedRect.width,
				height: draggedRect.height,
			},
			slot: shoppingDragSlot(rows),
			offsetY: 0,
			overIndex: fromIndex,
		};
		setPreviewItems(null);
		setDraggingId(id);
		setOffsetY(0);
		setOverIndex(fromIndex);
	};

	useEffect(() => {
		if (!draggingId) {
			return;
		}
		const onPointerMove = (event: PointerEvent) => {
			const session = sessionRef.current;
			if (!session) {
				return;
			}
			const nextOffset = shoppingDragClampOffset({
				offsetY: event.clientY - session.startY,
				fromIndex: session.fromIndex,
				rows: session.rows,
			});
			const nextIndex = shoppingDragIndexFromOffset({
				fromIndex: session.fromIndex,
				offsetY: nextOffset,
				slot: session.slot,
				count: session.rows.length,
			});
			sessionRef.current = {
				...session,
				offsetY: nextOffset,
				overIndex: nextIndex,
			};
			setOffsetY(nextOffset);
			setOverIndex(nextIndex);
		};
		const onPointerUp = () => {
			finishDrag();
		};
		window.addEventListener("pointermove", onPointerMove);
		window.addEventListener("pointerup", onPointerUp);
		window.addEventListener("pointercancel", onPointerUp);
		return () => {
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("pointerup", onPointerUp);
			window.removeEventListener("pointercancel", onPointerUp);
		};
	}, [draggingId]);

	useEffect(() => {
		if (
			previewItems &&
			JSON.stringify(previewItems) === JSON.stringify(items)
		) {
			setPreviewItems(null);
		}
	}, [items, previewItems]);

	const rowDragStyle = ({
		id,
		index,
		checked,
	}: {
		id: string;
		index: number;
		checked: boolean;
	}): {
		translateY: number;
		isDragging: boolean;
		origin: ShoppingDragOrigin | null;
	} => {
		const session = sessionRef.current;
		if (!session || overIndex === null || session.checked !== checked) {
			return { translateY: 0, isDragging: false, origin: null };
		}
		if (id === session.id) {
			return { translateY: offsetY, isDragging: true, origin: session.origin };
		}
		return {
			translateY: shoppingDragShiftY({
				index,
				fromIndex: session.fromIndex,
				toIndex: overIndex,
				slot: session.slot,
			}),
			isDragging: false,
			origin: null,
		};
	};

	return {
		draggingId,
		previewItems,
		registerRow,
		startDrag,
		rowDragStyle,
	};
}
