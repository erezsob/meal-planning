import { HOUSEHOLD_ID } from "../lib/constants";
import type { TableNames } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import { ensureDefaultHomeRows } from "./planSections";

/** shortcut: hand-listed tables, add one when schema.ts gains a table */
const ALL_TABLES = [
	"planSections",
	"shoppingLists",
] as const satisfies readonly TableNames[];

/**
 * Delete every row in the dev deployment, then insert the empty default home plan.
 * Playwright runs this before `pnpm test:e2e`. It wipes the database `pnpm dev` is using.
 */
export const clearAll = mutation({
	args: {},
	handler: async (ctx) => {
		const deleted: { table: TableNames; count: number }[] = [];

		for (const table of ALL_TABLES) {
			const rows = await ctx.db.query(table).collect();
			for (const row of rows) {
				await ctx.db.delete(row._id);
			}
			deleted.push({ table, count: rows.length });
		}

		await ensureDefaultHomeRows(ctx, HOUSEHOLD_ID);

		return { deleted };
	},
});
