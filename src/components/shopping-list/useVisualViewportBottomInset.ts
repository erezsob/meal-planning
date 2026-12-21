import { useSyncExternalStore } from "react";
import { visualViewportBottomInset } from "@/lib/visualViewport";

const readInset = (): number => {
	const viewport = window.visualViewport;
	if (!viewport) {
		return 0;
	}
	return visualViewportBottomInset({
		innerHeight: window.innerHeight,
		viewportHeight: viewport.height,
		viewportOffsetTop: viewport.offsetTop,
	});
};

const readHeight = (): number =>
	window.visualViewport?.height ?? window.innerHeight;

const subscribe = (onStoreChange: () => void) => {
	const viewport = window.visualViewport;
	window.addEventListener("resize", onStoreChange);
	viewport?.addEventListener("resize", onStoreChange);
	viewport?.addEventListener("scroll", onStoreChange);
	return () => {
		window.removeEventListener("resize", onStoreChange);
		viewport?.removeEventListener("resize", onStoreChange);
		viewport?.removeEventListener("scroll", onStoreChange);
	};
};

const getServerSnapshot = () => 0;

/**
 * Bottom inset of the visual viewport, used to keep the phone add field
 * above the on-screen keyboard.
 */
export function useVisualViewportBottomInset(): number {
	return useSyncExternalStore(subscribe, readInset, getServerSnapshot);
}

/**
 * Current keyboard-viewport height. Used to detect a keyboard that shrinks
 * the layout viewport together with the visual viewport.
 */
export function useVisualViewportHeight(): number {
	return useSyncExternalStore(subscribe, readHeight, getServerSnapshot);
}
