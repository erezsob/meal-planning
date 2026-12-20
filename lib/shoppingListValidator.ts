import { v } from "convex/values";

/** Convex validator for the household shopping list items array */
export const shoppingItemsValidator = v.array(
	v.object({
		id: v.string(),
		name: v.string(),
		count: v.number(),
		checked: v.boolean(),
		displayText: v.optional(v.string()),
	}),
);
