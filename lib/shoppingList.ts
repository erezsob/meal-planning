import { pipe } from "./fp";
import {
	type CustomPlansContent,
	type MainGridContent,
	WEEKDAY_KEYS,
	WEEKDAY_LABELS,
} from "./weekPlanTypes";

/** Trailing shopping-list count suffix such as ` x 2` */
const COUNT_SUFFIX = /^(.*) x ([1-9]\d*)$/;

/** Leading `- `, `* `, or `N. ` marker on a split piece */
const LEADING_LIST_MARKER = /^(?:- |\* |\d+\. )/;

/** Grocery text collected from one week-plan line */
export type GrocerySource = {
	grocery: string;
	lineLabel: string;
};

/** One persisted shopping-list row */
export type ShoppingItem = {
	id: string;
	name: string;
	count: number;
	checked: boolean;
	/** Confirmed edit text; omitted when display follows name and count */
	displayText?: string;
};

/** Parsed name and count from a typed, pasted, or grocery piece */
export type ParsedShoppingPiece = {
	name: string;
	count: number;
};

/** Confirmation row for Add to list */
export type AddToListConfirmationRow = {
	name: string;
	count: number;
	sourceLabels: string[];
	alreadyOnList: boolean;
	nextCount: number;
};

const isDigit = (value: string | undefined): boolean =>
	value !== undefined && value >= "0" && value <= "9";

const splitLineOnCommas = (line: string): string[] => {
	const parts: string[] = [];
	let current = "";
	for (let index = 0; index < line.length; index += 1) {
		const char = line[index] ?? "";
		const commaBetweenDigits =
			char === "," && isDigit(line[index - 1]) && isDigit(line[index + 1]);
		if (char === "," && !commaBetweenDigits) {
			parts.push(current);
			current = "";
			continue;
		}
		current = `${current}${char}`;
	}
	return [...parts, current];
};

const stripLeadingListMarker = (piece: string): string =>
	piece.replace(LEADING_LIST_MARKER, "");

/**
 * Split grocery, typed, or pasted text into shopping-list pieces.
 * Splits on newlines and commas except a comma between two digits.
 */
export function splitShoppingText(text: string): string[] {
	const split = pipe(
		text.split("\n"),
		(lines) => lines.flatMap(splitLineOnCommas),
		(pieces) => pieces.map((piece) => piece.trim()),
		(pieces) => pieces.filter((piece) => piece.length > 0),
	);
	return pipe(
		split,
		(pieces) => pieces.map(stripLeadingListMarker),
		(pieces) => pieces.map((piece) => piece.trim()),
		(pieces) => pieces.filter((piece) => piece.length > 0),
	);
}

/**
 * Parse a piece into a name and count.
 * A trailing ` x ` plus a whole number is the count; otherwise count is 1.
 */
export function parseShoppingPiece(piece: string): ParsedShoppingPiece {
	const match = COUNT_SUFFIX.exec(piece);
	const name = match?.[1]?.trim() ?? "";
	const countText = match?.[2];
	if (name.length > 0 && countText) {
		return { name, count: Number(countText) };
	}
	return { name: piece, count: 1 };
}

/** Case-insensitive identity key for a shopping item name */
export function shoppingItemKey(name: string): string {
	return name.trim().toLowerCase();
}

/**
 * Merge rows that share a name, keeping the first row's identity.
 * Counts add, and the survivor stays unfinished when any duplicate is unfinished.
 */
export function collapseShoppingItems(items: ShoppingItem[]): ShoppingItem[] {
	return items.reduce<ShoppingItem[]>((collapsed, item) => {
		const existingIndex = collapsed.findIndex(
			(entry) => shoppingItemKey(entry.name) === shoppingItemKey(item.name),
		);
		if (existingIndex === -1) {
			return [...collapsed, item];
		}
		return collapsed.map((entry, index) =>
			index === existingIndex
				? {
						...entry,
						count: entry.count + item.count,
						checked: entry.checked && item.checked,
						displayText: undefined,
					}
				: entry,
		);
	}, []);
}

/**
 * Visible item text. Count 1 shows the name; higher counts show `name x N`,
 * unless a confirmed edit stored display text.
 */
export function shoppingItemDisplay(item: ShoppingItem): string {
	if (item.displayText !== undefined && item.displayText.length > 0) {
		return item.displayText;
	}
	return item.count > 1 ? `${item.name} x ${item.count}` : item.name;
}

const collapseParsedPieces = (
	pieces: ParsedShoppingPiece[],
): ParsedShoppingPiece[] =>
	pieces.reduce<ParsedShoppingPiece[]>((collapsed, piece) => {
		const existingIndex = collapsed.findIndex(
			(entry) => shoppingItemKey(entry.name) === shoppingItemKey(piece.name),
		);
		if (existingIndex === -1) {
			return [...collapsed, piece];
		}
		return collapsed.map((entry, index) =>
			index === existingIndex
				? { ...entry, count: entry.count + piece.count }
				: entry,
		);
	}, []);

const parsedPiecesFromText = (text: string): ParsedShoppingPiece[] =>
	collapseParsedPieces(splitShoppingText(text).map(parseShoppingPiece));

/**
 * Add typed, pasted, or confirmed pieces to the list.
 * New and returning items move to the top in written order.
 * A bought identical item starts over at the incoming count.
 */
export function addShoppingTexts({
	items,
	texts,
	createId,
}: {
	items: ShoppingItem[];
	texts: string[];
	createId: () => string;
}): ShoppingItem[] {
	const current = collapseShoppingItems(items);
	const incoming = collapseParsedPieces(texts.flatMap(parsedPiecesFromText));
	if (incoming.length === 0) {
		return current;
	}

	const incomingKeys = incoming.map((piece) => shoppingItemKey(piece.name));
	const touched = incoming.map((piece) => {
		const existing = current.find(
			(item) => shoppingItemKey(item.name) === shoppingItemKey(piece.name),
		);
		if (!existing) {
			return {
				id: createId(),
				name: piece.name,
				count: piece.count,
				checked: false,
			};
		}
		return {
			id: existing.id,
			name: existing.name,
			count: existing.checked ? piece.count : existing.count + piece.count,
			checked: false,
		};
	});
	const rest = current.filter(
		(item) => !incomingKeys.includes(shoppingItemKey(item.name)),
	);
	return [...touched, ...rest];
}

/**
 * Confirm an edit. Empty text keeps the previous item.
 * A name that matches another row merges counts into that row.
 */
export function editShoppingItem({
	items,
	id,
	text,
}: {
	items: ShoppingItem[];
	id: string;
	text: string;
}): ShoppingItem[] {
	const trimmed = text.trim();
	if (trimmed.length === 0) {
		return items;
	}

	const current = items.find((item) => item.id === id);
	if (!current) {
		return items;
	}

	const parsed = parseShoppingPiece(trimmed);
	const match = items.find(
		(item) =>
			item.id !== id &&
			shoppingItemKey(item.name) === shoppingItemKey(parsed.name),
	);

	if (!match) {
		return items.map((item) =>
			item.id === id
				? {
						...item,
						name: parsed.name,
						count: parsed.count,
						displayText: trimmed,
					}
				: item,
		);
	}

	const merged: ShoppingItem = {
		id: match.id,
		name: match.name,
		count: match.count + parsed.count,
		checked: false,
	};
	const withoutEdited = items.filter((item) => item.id !== id);
	if (match.checked) {
		return [merged, ...withoutEdited.filter((item) => item.id !== match.id)];
	}
	return withoutEdited.map((item) => (item.id === match.id ? merged : item));
}

/** Set checked state without moving the item */
export function setShoppingItemChecked({
	items,
	id,
	checked,
}: {
	items: ShoppingItem[];
	id: string;
	checked: boolean;
}): ShoppingItem[] {
	return items.map((item) => (item.id === id ? { ...item, checked } : item));
}

/** Remove one item by id */
export function deleteShoppingItem({
	items,
	id,
}: {
	items: ShoppingItem[];
	id: string;
}): ShoppingItem[] {
	return items.filter((item) => item.id !== id);
}

/** Raise an item count by 1 and refresh default display text */
export function bumpShoppingItemCount({
	items,
	id,
}: {
	items: ShoppingItem[];
	id: string;
}): ShoppingItem[] {
	return items.map((item) =>
		item.id === id
			? { ...item, count: item.count + 1, displayText: undefined }
			: item,
	);
}

/** Persist a new order from the given item ids */
export function reorderShoppingItems({
	items,
	orderedIds,
}: {
	items: ShoppingItem[];
	orderedIds: string[];
}): ShoppingItem[] {
	const byId = new Map(items.map((item) => [item.id, item]));
	const ordered = orderedIds.flatMap((id) => {
		const item = byId.get(id);
		return item ? [item] : [];
	});
	const missing = items.filter((item) => !orderedIds.includes(item.id));
	return [...ordered, ...missing];
}

/**
 * Reorder unfinished or bought rows while leaving the other group in place.
 */
export function reorderShoppingSection({
	items,
	checked,
	orderedIds,
}: {
	items: ShoppingItem[];
	checked: boolean;
	orderedIds: string[];
}): ShoppingItem[] {
	const collapsed = collapseShoppingItems(items);
	const section = collapsed.filter((item) => item.checked === checked);
	const reordered = reorderShoppingItems({ items: section, orderedIds });
	const sectionIndexes = collapsed.flatMap((item, index) =>
		item.checked === checked ? [index] : [],
	);
	return collapsed.map((item, index) => {
		const sectionPosition = sectionIndexes.indexOf(index);
		if (sectionPosition === -1) {
			return item;
		}
		return reordered[sectionPosition] ?? item;
	});
}

/** Move one item to a new index */
export function moveShoppingItem({
	items,
	id,
	toIndex,
}: {
	items: ShoppingItem[];
	id: string;
	toIndex: number;
}): ShoppingItem[] {
	const fromIndex = items.findIndex((item) => item.id === id);
	if (fromIndex === -1) {
		return items;
	}
	const bounded = Math.max(0, Math.min(toIndex, items.length - 1));
	const without = items.filter((item) => item.id !== id);
	const moved = items[fromIndex];
	if (!moved) {
		return items;
	}
	return [...without.slice(0, bounded), moved, ...without.slice(bounded)];
}

/** Grocery sources from This week or Previous week, ignoring dish text */
export function grocerySourcesFromMainGrid(
	content: MainGridContent,
): GrocerySource[] {
	const weekdaySources = WEEKDAY_KEYS.map((key) => ({
		grocery: content.weekdays[key].grocery,
		lineLabel: WEEKDAY_LABELS[key],
	}));
	const backlogSources = content.backlog.map((cell) => ({
		grocery: cell.grocery,
		lineLabel: "Backlog",
	}));
	return [
		...weekdaySources,
		{ grocery: content.weeklyLunch.grocery, lineLabel: "Weekly lunch" },
		{
			grocery: content.weeklyBreakfast.grocery,
			lineLabel: "Weekly breakfast",
		},
		...backlogSources,
	];
}

/** Grocery sources from Custom plans, ignoring dish text */
export function grocerySourcesFromCustomPlans(
	content: CustomPlansContent,
): GrocerySource[] {
	return content.rows.map((row) => ({
		grocery: row.grocery,
		lineLabel: row.category.trim() || "Custom plan",
	}));
}

/** True when the splitter would produce at least one piece from these sources */
export function grocerySourcesHaveItems(sources: GrocerySource[]): boolean {
	return sources.some((source) => splitShoppingText(source.grocery).length > 0);
}

/**
 * Build Add to list confirmation rows for one section.
 * Identical names collapse and keep every source line label.
 */
export function buildAddToListConfirmation({
	sources,
	items,
}: {
	sources: GrocerySource[];
	items: ShoppingItem[];
}): AddToListConfirmationRow[] {
	const rows = sources.reduce<
		Array<{ name: string; count: number; sourceLabels: string[] }>
	>((collapsed, source) => {
		const pieces = splitShoppingText(source.grocery).map(parseShoppingPiece);
		return pieces.reduce((inner, piece) => {
			const existingIndex = inner.findIndex(
				(row) => shoppingItemKey(row.name) === shoppingItemKey(piece.name),
			);
			if (existingIndex === -1) {
				return [
					...inner,
					{
						name: piece.name,
						count: piece.count,
						sourceLabels: [source.lineLabel],
					},
				];
			}
			return inner.map((row, index) =>
				index === existingIndex
					? {
							...row,
							count: row.count + piece.count,
							sourceLabels: row.sourceLabels.includes(source.lineLabel)
								? row.sourceLabels
								: [...row.sourceLabels, source.lineLabel],
						}
					: row,
			);
		}, collapsed);
	}, []);

	return rows.map((row) => {
		const existing = items.find(
			(item) => shoppingItemKey(item.name) === shoppingItemKey(row.name),
		);
		const currentCount = existing && !existing.checked ? existing.count : 0;
		return {
			name: row.name,
			count: row.count,
			sourceLabels: row.sourceLabels,
			alreadyOnList: existing !== undefined && !existing.checked,
			nextCount: currentCount + row.count,
		};
	});
}

/** Confirmation piece text that preserves a collapsed count */
export function confirmationRowAddText(row: AddToListConfirmationRow): string {
	return row.count > 1 ? `${row.name} x ${row.count}` : row.name;
}
