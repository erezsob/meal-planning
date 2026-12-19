import { useSyncExternalStore } from "react";
import { NARROW_SCREEN_MEDIA_QUERY } from "@/lib/constants";

const subscribe = (onStoreChange: () => void) => {
	const media = window.matchMedia(NARROW_SCREEN_MEDIA_QUERY);
	media.addEventListener("change", onStoreChange);
	return () => media.removeEventListener("change", onStoreChange);
};

const getSnapshot = () => window.matchMedia(NARROW_SCREEN_MEDIA_QUERY).matches;

const getServerSnapshot = () => false;

/**
 * True when the viewport is below the week-plan `md` breakpoint.
 */
export function useNarrowScreen(): boolean {
	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
