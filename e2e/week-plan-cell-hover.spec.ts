import { expect, test } from "@playwright/test";

/**
 * A short week-plan cell in a tall row must stay hoverable across the whole cell.
 * Firefox used to size the hit target to the first line only.
 */
test("short cell in a tall row is hoverable below the first line", async ({
	page,
}) => {
	await page.goto("/");
	await expect(
		page.getByRole("heading", { level: 1, name: "Weekly plan", exact: true }),
	).toBeVisible();

	const table = page
		.getByRole("region", { name: "This week" })
		.locator("table");

	const setCell = async (label: string, value: string) => {
		const button = table.getByRole("button", { name: label });
		await button.click();
		await page.keyboard.press("Enter");
		const field = table.getByRole("textbox", { name: label });
		await expect(field).toBeVisible();
		await field.fill(value);
		await field.blur();
	};

	const dishName = "Monday dish";
	const groceryName = "Monday grocery list";
	const dishButton = table.getByRole("button", { name: dishName });
	await dishButton.click();
	await page.keyboard.press("Enter");
	const dishField = table.getByRole("textbox", { name: dishName });
	await expect(dishField).toBeVisible();
	const originalDish = await dishField.inputValue();
	await dishField.blur();

	const groceryButton = table.getByRole("button", { name: groceryName });
	await groceryButton.click();
	await page.keyboard.press("Enter");
	const groceryField = table.getByRole("textbox", { name: groceryName });
	await expect(groceryField).toBeVisible();
	const originalGrocery = await groceryField.inputValue();
	await groceryField.blur();

	try {
		await setCell(dishName, "pasta\nsalad\nbread");
		await setCell(groceryName, "tomatoes");
		await expect(table.getByText("salad")).toBeVisible();

		const grocery = table.getByRole("button", { name: groceryName });
		const sizes = await grocery.evaluate((el) => {
			const td = el.closest("td");
			return {
				buttonH: el.getBoundingClientRect().height,
				tdH: td?.getBoundingClientRect().height ?? 0,
			};
		});
		expect(sizes.buttonH).toBeGreaterThan(sizes.tdH - 2);

		const box = await grocery.evaluate((el) => {
			const td = el.closest("td")?.getBoundingClientRect();
			return td
				? { x: td.x, y: td.y, width: td.width, height: td.height }
				: null;
		});
		expect(box).not.toBeNull();
		if (!box) return;

		await page.mouse.move(box.x + 24, box.y + box.height * 0.85);
		const hover = await grocery.evaluate((el) => ({
			hovered: el.matches(":hover"),
			tdHovered: el.closest("td")?.matches(":hover") ?? false,
		}));
		expect(hover.hovered || hover.tdHovered).toBe(true);
	} finally {
		await setCell(dishName, originalDish);
		await setCell(groceryName, originalGrocery);
	}
});

test("active cell editor stays inside its row", async ({ page }) => {
	await page.goto("/");
	await expect(
		page.getByRole("heading", { level: 1, name: "Weekly plan", exact: true }),
	).toBeVisible();

	const table = page
		.getByRole("region", { name: "This week" })
		.locator("table");
	const fieldName = "Saturday dish";
	const button = table.getByRole("button", { name: fieldName });
	await button.click();
	await page.keyboard.press("Enter");
	const field = table.getByRole("textbox", { name: fieldName });
	await expect(field).toBeVisible();

	const bounds = await field.evaluate((el) => {
		const td = el.closest("td");
		const fieldBox = el.getBoundingClientRect();
		const tdBox = td?.getBoundingClientRect();
		return {
			fieldBottom: fieldBox.bottom,
			tdBottom: tdBox?.bottom ?? 0,
			fieldH: fieldBox.height,
			tdH: tdBox?.height ?? 0,
		};
	});

	expect(bounds.fieldBottom).toBeLessThanOrEqual(bounds.tdBottom + 1);
	expect(bounds.fieldH).toBeLessThanOrEqual(bounds.tdH);

	await field.blur();
});
