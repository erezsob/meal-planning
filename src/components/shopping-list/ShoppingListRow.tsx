import { GripVertical, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/lib/components/button";
import { ShoppingCheck } from "./ShoppingCheck";
import { Input } from "@/lib/components/input";
import {
	SHOPPING_DRAG_SCALE,
	SHOPPING_LIST_LABELS,
	SHOPPING_SWIPE_START_PX,
	SHOPPING_SWIPE_THRESHOLD_PX,
} from "@/lib/constants";
import type { ShoppingDragOrigin } from "./useShoppingListDrag";
import { shoppingItemDisplay, type ShoppingItem } from "@/lib/shoppingList";
import { cn } from "@/lib/utils";

interface ShoppingListRowProps {
	item: ShoppingItem;
	narrow: boolean;
	onCheckedChange: (checked: boolean) => void;
	onEdit: (text: string) => void;
	onDelete: () => void;
	onBumpCount: () => void;
	onMove: (toIndex: number) => void;
	onDragStart: (drag: { id: string; clientY: number }) => void;
	onRowNode: (id: string, node: HTMLElement | null) => void;
	index: number;
	translateY: number;
	isDragging: boolean;
	animateShift: boolean;
	dragOrigin: ShoppingDragOrigin | null;
	isEntering: boolean;
	isLeaving: boolean;
}

/**
 * One shopping-list row with check, edit, delete, reorder, and phone swipe.
 */
export function ShoppingListRow({
	item,
	narrow,
	onCheckedChange,
	onEdit,
	onDelete,
	onBumpCount,
	onMove,
	onDragStart,
	onRowNode,
	index,
	translateY,
	isDragging,
	animateShift,
	dragOrigin,
	isEntering,
	isLeaving,
}: ShoppingListRowProps) {
	const display = shoppingItemDisplay(item);
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState(display);
	const [offsetX, setOffsetX] = useState(0);
	const [swiping, setSwiping] = useState(false);
	const startX = useRef<number | null>(null);
	const swiped = useRef(false);
	const offsetXRef = useRef(0);
	const setRowNode = (node: HTMLLIElement | null) => {
		onRowNode(item.id, node);
	};

	const confirmEdit = () => {
		onEdit(draft);
		setEditing(false);
	};

	return (
		<li
			ref={setRowNode}
			data-shopping-item-id={item.id}
			data-shopping-dragging={isDragging ? "" : undefined}
			data-shopping-leaving={isLeaving ? "" : undefined}
			style={
				isDragging && dragOrigin
					? {
							top: dragOrigin.top,
							left: dragOrigin.left,
							width: dragOrigin.width,
							transform: `translateY(${translateY}px) scale(${SHOPPING_DRAG_SCALE})`,
						}
					: {
							transform:
								translateY === 0 ? undefined : `translateY(${translateY}px)`,
						}
			}
			className={cn(
				"rounded-md border border-border bg-card",
				isDragging
					? "fixed z-50 overflow-visible shadow-lg ring-2 ring-ring"
					: "relative overflow-hidden",
				animateShift &&
					!isDragging &&
					"transition-transform duration-150 motion-reduce:transition-none",
				isDragging && "pointer-events-none",
				isLeaving &&
					"animate-out fade-out-0 slide-out-to-right-2 duration-200 motion-reduce:animate-none",
				isEntering &&
					"animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none",
				offsetX < 0 && "bg-destructive/80",
				offsetX > 0 && "bg-primary/30",
			)}
		>
			<div
				className={cn(
					"flex items-center gap-2 bg-card px-2 py-2",
					!swiping &&
						"transition-transform duration-150 motion-reduce:transition-none",
					swiping && "touch-none will-change-transform select-none",
					narrow && !swiping && "touch-pan-y",
					isDragging && "opacity-90",
				)}
				style={{ transform: `translateX(${offsetX}px)` }}
				onPointerDown={(event) => {
					if (!narrow || editing || isDragging) {
						return;
					}
					if (
						event.target instanceof Element &&
						event.target.closest("[data-shopping-handle]")
					) {
						return;
					}
					startX.current = event.clientX;
					swiped.current = false;
					offsetXRef.current = 0;
				}}
				onPointerMove={(event) => {
					if (startX.current === null) {
						return;
					}
					const nextOffset = event.clientX - startX.current;
					if (
						!swiped.current &&
						Math.abs(nextOffset) <= SHOPPING_SWIPE_START_PX
					) {
						return;
					}
					if (!swiped.current) {
						swiped.current = true;
						setSwiping(true);
						event.currentTarget.setPointerCapture?.(event.pointerId);
					}
					event.preventDefault();
					offsetXRef.current = nextOffset;
					setOffsetX(nextOffset);
				}}
				onPointerUp={() => {
					if (startX.current === null) {
						return;
					}
					const releasedOffset = offsetXRef.current;
					if (releasedOffset <= -SHOPPING_SWIPE_THRESHOLD_PX) {
						onDelete();
					} else if (releasedOffset >= SHOPPING_SWIPE_THRESHOLD_PX) {
						onBumpCount();
					}
					startX.current = null;
					offsetXRef.current = 0;
					setSwiping(false);
					setOffsetX(0);
				}}
				onPointerCancel={() => {
					startX.current = null;
					offsetXRef.current = 0;
					setSwiping(false);
					setOffsetX(0);
				}}
			>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					data-shopping-handle=""
					aria-label={`${SHOPPING_LIST_LABELS.reorder} ${display}`}
					className={cn(
						"touch-none cursor-grab",
						isDragging && "cursor-grabbing",
					)}
					onPointerDown={(event) => {
						event.preventDefault();
						event.currentTarget.setPointerCapture(event.pointerId);
						onDragStart({ id: item.id, clientY: event.clientY });
					}}
					onKeyDown={(event) => {
						if (event.key === "ArrowUp") {
							event.preventDefault();
							onMove(index - 1);
						}
						if (event.key === "ArrowDown") {
							event.preventDefault();
							onMove(index + 1);
						}
					}}
				>
					<GripVertical />
				</Button>
				<ShoppingCheck
					checked={item.checked}
					label={display}
					onCheckedChange={onCheckedChange}
				/>
				{editing ? (
					<Input
						aria-label={`Edit ${display}`}
						value={draft}
						autoFocus
						onChange={(event) => setDraft(event.target.value)}
						onFocus={(event) => {
							event.currentTarget.scrollIntoView?.({
								block: "center",
								inline: "nearest",
							});
						}}
						onBlur={confirmEdit}
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								event.preventDefault();
								confirmEdit();
							}
						}}
					/>
				) : (
					<Button
						type="button"
						variant="ghost"
						aria-label={display}
						className={cn(
							"min-w-0 flex-1 justify-start text-left text-sm transition-opacity duration-200",
							item.checked && "text-muted-foreground line-through",
						)}
						onClick={() => {
							if (swiped.current) {
								swiped.current = false;
								return;
							}
							setDraft(display);
							setEditing(true);
						}}
					>
						{display}
					</Button>
				)}
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					aria-label={`${SHOPPING_LIST_LABELS.deleteItem} ${display}`}
					onClick={onDelete}
				>
					<Trash2 />
				</Button>
			</div>
		</li>
	);
}
