import { useEffect, useRef, useState } from "react";
import {
	REDUCED_MOTION_MEDIA_QUERY,
	SHOPPING_ROW_MOTION_MS,
} from "@/lib/constants";
import { findShoppingItemByName, type ShoppingItem } from "@/lib/shoppingList";

const motionDurationMs = (): number =>
	window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches
		? 0
		: SHOPPING_ROW_MOTION_MS;

/**
 * Enter and leave motion for shopping rows, keyed by persisted item id.
 *
 * @param items - Current shopping list
 * @returns Leaving and entering ids plus start and stop helpers
 */
export function useShoppingRowMotion(items: ShoppingItem[]) {
	const [leavingIds, setLeavingIds] = useState<string[]>([]);
	const [enteringIds, setEnteringIds] = useState<string[]>([]);
	const leaveTimers = useRef<number[]>([]);
	const knownIds = useRef<Set<string> | null>(null);

	useEffect(() => {
		return () => {
			leaveTimers.current.forEach((timer) => {
				window.clearTimeout(timer);
			});
		};
	}, []);

	const startLeaving = (id: string) => {
		const motionMs = motionDurationMs();
		setLeavingIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
		const timer = window.setTimeout(() => {
			setLeavingIds((ids) => ids.filter((entry) => entry !== id));
		}, motionMs);
		leaveTimers.current = [...leaveTimers.current, timer];
	};

	const stopLeaving = (id: string) => {
		setLeavingIds((ids) => ids.filter((entry) => entry !== id));
	};

	const stopLeavingForName = (name: string) => {
		const match = findShoppingItemByName(items, name);
		if (match) {
			stopLeaving(match.id);
		}
	};

	useEffect(() => {
		const ids = items.map((item) => item.id);
		if (knownIds.current === null) {
			knownIds.current = new Set(ids);
			return;
		}
		const added = ids.filter((id) => !knownIds.current?.has(id));
		ids.forEach((id) => {
			knownIds.current?.add(id);
		});
		if (added.length === 0) {
			return;
		}
		const motionMs = motionDurationMs();
		setEnteringIds((current) => [...current, ...added]);
		const timer = window.setTimeout(() => {
			setEnteringIds((current) => current.filter((id) => !added.includes(id)));
		}, motionMs);
		leaveTimers.current = [...leaveTimers.current, timer];
	}, [items]);

	return {
		leavingIds,
		enteringIds,
		startLeaving,
		stopLeaving,
		stopLeavingForName,
	};
}
