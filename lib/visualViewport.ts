import { SHOPPING_KEYBOARD_INSET_OPEN_PX } from "@/lib/constants";

/** Layout and visual viewport sizes used to place UI above a keyboard */
export type VisualViewportBox = {
	innerHeight: number;
	viewportHeight: number;
	viewportOffsetTop: number;
};

/**
 * Distance from the layout viewport bottom to the visual viewport bottom.
 * That gap is the on-screen keyboard, plus any visual-viewport pan.
 *
 * @param box - Current window and visualViewport measurements
 * @returns Non-negative inset in CSS pixels
 */
export function visualViewportBottomInset(box: VisualViewportBox): number {
	return Math.max(
		0,
		box.innerHeight - box.viewportHeight - box.viewportOffsetTop,
	);
}

/**
 * True when the visual viewport has shrunk enough to mean a keyboard is open.
 *
 * @param insetPx - Bottom inset from {@link visualViewportBottomInset}
 */
export function isKeyboardInsetOpen(insetPx: number): boolean {
	return insetPx >= SHOPPING_KEYBOARD_INSET_OPEN_PX;
}
