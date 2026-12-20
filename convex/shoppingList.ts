import { v } from "convex/values";
import {
	addShoppingTexts,
	bumpShoppingItemCount,
	collapseShoppingItems,
	deleteShoppingItem,
	editShoppingItem,
	reorderShoppingItems,
	setShoppingItemChecked,
	type ShoppingItem,
} from "../lib/shoppingList";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";

async function loadList(ctx: QueryCtx | MutationCtx, householdId: string) {
	return await ctx.db
		.query("shoppingLists")
		.withIndex("by_household", (q) => q.eq("householdId", householdId))
		.first();
}

async function ensureList(
	ctx: MutationCtx,
	householdId: string,
): Promise<{ id: Id<"shoppingLists">; items: ShoppingItem[] }> {
	const existing = await loadList(ctx, householdId);
	if (existing) {
		return { id: existing._id, items: collapseShoppingItems(existing.items) };
	}

	const now = Date.now();
	const id = await ctx.db.insert("shoppingLists", {
		householdId,
		items: [],
		updatedAt: now,
	});
	return { id, items: [] };
}

async function saveItems({
	ctx,
	householdId,
	items,
}: {
	ctx: MutationCtx;
	householdId: string;
	items: ShoppingItem[];
}): Promise<ShoppingItem[]> {
	const list = await ensureList(ctx, householdId);
	const collapsed = collapseShoppingItems(items);
	await ctx.db.patch(list.id, { items: collapsed, updatedAt: Date.now() });
	return collapsed;
}

/**
 * Load the household shopping list. Missing lists read as empty.
 */
export const get = query({
	args: { householdId: v.string() },
	handler: async (ctx, args) => {
		const list = await loadList(ctx, args.householdId);
		return collapseShoppingItems(list?.items ?? []);
	},
});

/**
 * Add typed, pasted, or confirmed pieces to the shopping list.
 */
export const addTexts = mutation({
	args: {
		householdId: v.string(),
		texts: v.array(v.string()),
	},
	handler: async (ctx, args) => {
		const list = await ensureList(ctx, args.householdId);
		const items = addShoppingTexts({
			items: list.items,
			texts: args.texts,
			createId: () => crypto.randomUUID(),
		});
		return await saveItems({
			ctx,
			householdId: args.householdId,
			items,
		});
	},
});

/** Check or uncheck one shopping item */
export const setChecked = mutation({
	args: {
		householdId: v.string(),
		id: v.string(),
		checked: v.boolean(),
	},
	handler: async (ctx, args) => {
		const list = await ensureList(ctx, args.householdId);
		return await saveItems({
			ctx,
			householdId: args.householdId,
			items: setShoppingItemChecked({
				items: list.items,
				id: args.id,
				checked: args.checked,
			}),
		});
	},
});

/** Confirm an item edit */
export const editItem = mutation({
	args: {
		householdId: v.string(),
		id: v.string(),
		text: v.string(),
	},
	handler: async (ctx, args) => {
		const list = await ensureList(ctx, args.householdId);
		return await saveItems({
			ctx,
			householdId: args.householdId,
			items: editShoppingItem({
				items: list.items,
				id: args.id,
				text: args.text,
			}),
		});
	},
});

/** Delete one shopping item */
export const deleteItem = mutation({
	args: {
		householdId: v.string(),
		id: v.string(),
	},
	handler: async (ctx, args) => {
		const list = await ensureList(ctx, args.householdId);
		return await saveItems({
			ctx,
			householdId: args.householdId,
			items: deleteShoppingItem({ items: list.items, id: args.id }),
		});
	},
});

/** Raise one item count by 1 */
export const bumpCount = mutation({
	args: {
		householdId: v.string(),
		id: v.string(),
	},
	handler: async (ctx, args) => {
		const list = await ensureList(ctx, args.householdId);
		return await saveItems({
			ctx,
			householdId: args.householdId,
			items: bumpShoppingItemCount({ items: list.items, id: args.id }),
		});
	},
});

/** Persist a reordered shopping list */
export const reorder = mutation({
	args: {
		householdId: v.string(),
		orderedIds: v.array(v.string()),
	},
	handler: async (ctx, args) => {
		const list = await ensureList(ctx, args.householdId);
		return await saveItems({
			ctx,
			householdId: args.householdId,
			items: reorderShoppingItems({
				items: list.items,
				orderedIds: args.orderedIds,
			}),
		});
	},
});
