import { expect, test } from "@playwright/test";
import { openHydratedWeekPlan } from "./open-week-plan";

/**
 * Desktop week-plan tables select on click, move with arrows, and edit by typing.
 * Escape returns to the selected field and keeps the typed text.
 */
test("week plan fields select, move, edit, and escape", async ({ page }) => {
	await openHydratedWeekPlan(page);

	const table = page
		.getByRole("region", { name: "This week" })
		.locator("table");
	const dishName = "Sunday dish";
	const groceryName = "Sunday grocery list";
	const dish = table.getByRole("button", { name: dishName });
	await dish.click();
	await expect(table.getByRole("textbox", { name: dishName })).toHaveCount(0);
	await expect(dish).toBeFocused();
	await page.keyboard.press("Enter");
	const original = await table
		.getByRole("textbox", { name: dishName })
		.inputValue();
	await page.keyboard.press("Escape");
	await expect(dish).toBeFocused();

	await page.keyboard.press("ArrowRight");
	const grocery = table.getByRole("button", { name: groceryName });
	await expect(grocery).toBeFocused();

	await page.keyboard.press("ArrowLeft");
	await expect(dish).toBeFocused();
	await page.keyboard.type("x");
	const field = table.getByRole("textbox", { name: dishName });
	await expect(field).toBeVisible();
	await expect(field).toHaveValue("x");

	try {
		await field.fill("selection check");
		await page.keyboard.press("Escape");
		await expect(table.getByRole("textbox", { name: dishName })).toHaveCount(0);
		await expect(table.getByText("selection check")).toBeVisible();
		await expect(dish).toBeFocused();
	} finally {
		await dish.click();
		await page.keyboard.press("Enter");
		await table.getByRole("textbox", { name: dishName }).fill(original);
		await table.getByRole("textbox", { name: dishName }).blur();
		await page.waitForTimeout(500);
	}
});
