import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { openHydratedWeekPlan } from "./open-week-plan";

/**
 * Phone home is the shopping list; desktop `/` stays the week plan.
 * The journey adds an item, copies grocery text, checks, and reorders.
 */
test.beforeAll(() => {
	execSync("pnpm seed:clear-all", { stdio: "inherit" });
});

test("shopping list is phone home and desktop stays on the week plan", async ({
	page,
	context,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/");
	await expect(
		page.getByRole("heading", { level: 1, name: "Weekly plan", exact: true }),
	).toBeVisible();

	const phone = await context.newPage();
	await phone.setViewportSize({ width: 390, height: 844 });
	await phone.goto("/");
	await expect(
		phone.getByRole("heading", {
			level: 1,
			name: "Shopping list",
			exact: true,
		}),
	).toBeVisible();
	await expect(phone).toHaveURL(/\/shopping$/);
	await phone.goto("/plan");
	await expect(
		phone.getByRole("heading", { level: 1, name: "Weekly plan", exact: true }),
	).toBeVisible();
	await phone.close();
});

test("adds, copies grocery text, checks, and reorders", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await openHydratedWeekPlan(page);

	const table = page
		.getByRole("region", { name: "This week" })
		.locator("table");
	const grocery = table.getByRole("button", {
		name: "Monday grocery list (empty)",
	});
	await grocery.click();
	await page.keyboard.press("Enter");
	const groceryField = table.getByRole("textbox", {
		name: "Monday grocery list",
	});
	await groceryField.fill("eggs, milk");
	await groceryField.blur();

	await page
		.getByRole("region", { name: "This week" })
		.getByRole("button", { name: "Add to list" })
		.click();
	await expect(page.getByRole("dialog")).toBeVisible();
	await page.getByRole("button", { name: "Add checked items" }).click();

	await page.getByRole("link", { name: "Shopping list" }).click();
	await expect(
		page.getByRole("heading", { level: 1, name: "Shopping list" }),
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: "eggs", exact: true }),
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: "milk", exact: true }),
	).toBeVisible();

	await page.getByLabel("Add item").fill("tea");
	await page.getByRole("button", { name: "Add item" }).click();
	await expect(
		page.getByRole("button", { name: "tea", exact: true }),
	).toBeVisible();

	await page.getByRole("checkbox", { name: "eggs" }).click();
	await expect(page.getByRole("checkbox", { name: "eggs" })).toBeChecked();

	await page.getByRole("button", { name: "Reorder tea" }).focus();
	await page.keyboard.press("ArrowDown");
	const itemButtons = page.getByRole("listitem").getByRole("button", {
		name: /^(tea|eggs|milk)$/,
	});
	await expect(itemButtons.nth(0)).toHaveText("eggs");
	await expect(itemButtons.nth(1)).toHaveText("tea");
});
