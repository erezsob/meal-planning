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

	await page.getByRole("textbox", { name: "Add item" }).fill("tea");
	await page.getByRole("button", { name: "Add item" }).click();
	await expect(
		page.getByRole("button", { name: "tea", exact: true }),
	).toBeVisible();

	await page.getByRole("textbox", { name: "Add item" }).fill("milk");
	await page.getByRole("button", { name: "Add item" }).click();
	await expect(
		page.getByRole("button", { name: "milk x 2", exact: true }),
	).toBeVisible();
	await expect(page.getByRole("checkbox", { name: /^milk/ })).toHaveCount(1);
	const milkCheck = page.getByRole("checkbox", { name: "milk x 2" });
	const milkCheckBox = await milkCheck.boundingBox();
	const milkCheckRadius = await milkCheck.evaluate(
		(node) => getComputedStyle(node).borderTopLeftRadius,
	);
	expect(milkCheckBox && milkCheckBox.width >= 28).toBeTruthy();
	expect(
		milkCheckBox &&
			Number.parseFloat(milkCheckRadius) >= milkCheckBox.width / 2 - 1,
	).toBeTruthy();

	await page.getByRole("button", { name: "Reorder milk x 2" }).focus();
	await page.keyboard.press("ArrowDown");
	const itemButtons = page
		.getByRole("listitem")
		.getByRole("button", { name: /^(tea|milk x 2|eggs)$/ });
	await expect(itemButtons.nth(0)).toHaveText("tea");
	await expect(itemButtons.nth(1)).toHaveText("milk x 2");

	const teaHandle = page.getByRole("button", { name: "Reorder tea" });
	const teaHandleBox = await teaHandle.boundingBox();
	const milkRow = page.locator("[data-shopping-item-id]").filter({
		has: page.getByRole("button", { name: "milk x 2", exact: true }),
	});
	const milkBox = await milkRow.boundingBox();
	expect(teaHandleBox && milkBox).toBeTruthy();
	if (teaHandleBox && milkBox) {
		await page.mouse.move(
			teaHandleBox.x + teaHandleBox.width / 2,
			teaHandleBox.y + teaHandleBox.height / 2,
		);
		await page.mouse.down();
		const teaRow = page.locator("[data-shopping-item-id]").filter({
			has: page.getByRole("button", { name: "tea", exact: true }),
		});
		const teaBefore = await teaRow.boundingBox();
		await page.mouse.move(
			teaHandleBox.x + teaHandleBox.width / 2,
			milkBox.y + milkBox.height / 2,
			{ steps: 10 },
		);
		const dragging = page.locator("[data-shopping-dragging]");
		await expect(dragging).toBeVisible();
		const teaDuring = await teaRow.boundingBox();
		const pointerDelta =
			milkBox.y +
			milkBox.height / 2 -
			(teaHandleBox.y + teaHandleBox.height / 2);
		expect(
			teaBefore &&
				teaDuring &&
				Math.abs(teaDuring.y - teaBefore.y - pointerDelta) < 8,
		).toBeTruthy();
		await expect(dragging).toHaveCSS("transform", /matrix/);
		const dropY = teaDuring?.y;
		const dropWatch = page.evaluate(async () => {
			const row = [
				...document.querySelectorAll("[data-shopping-item-id]"),
			].find((entry) => entry.textContent?.includes("tea"));
			const tops: number[] = [];
			const start = performance.now();
			await new Promise<void>((resolve) => {
				const tick = () => {
					if (row) {
						tops.push(row.getBoundingClientRect().top);
					}
					if (performance.now() - start > 300) {
						resolve();
						return;
					}
					requestAnimationFrame(tick);
				};
				requestAnimationFrame(tick);
			});
			return tops;
		});
		await page.mouse.up();
		const tops = await dropWatch;
		expect(
			dropY !== undefined &&
				tops.length > 0 &&
				tops.every((top) => Math.abs(top - dropY) < 8),
		).toBeTruthy();
		await expect(itemButtons.nth(0)).toHaveText("milk x 2");
		await expect(itemButtons.nth(1)).toHaveText("tea");
	}

	await page.getByRole("checkbox", { name: "eggs" }).click();
	await expect(page.getByText("Bought (1)")).toBeVisible();
	await expect(page.getByRole("checkbox", { name: "eggs" })).not.toBeVisible();
	const boughtControl = page.getByRole("button", { name: "Bought (1)" });
	await expect(boughtControl).toHaveCSS("border-top-width", "0px");
	await expect(boughtControl.locator("xpath=..")).toHaveCSS(
		"border-top-width",
		"0px",
	);
	await boughtControl.click();
	await expect(page.getByRole("checkbox", { name: "eggs" })).toBeChecked();
	const bought = page.getByText("Bought (1)");
	const eggs = page.getByRole("checkbox", { name: "eggs" });
	const boughtBox = await bought.boundingBox();
	const eggsBox = await eggs.boundingBox();
	expect(boughtBox && eggsBox && eggsBox.y > boughtBox.y).toBeTruthy();
	await boughtControl.click();
	await expect(page.getByRole("checkbox", { name: "eggs" })).not.toBeVisible();
	await boughtControl.click();
	await expect(page.getByRole("checkbox", { name: "eggs" })).toBeVisible();

	await page.getByRole("textbox", { name: "Add item" }).fill("eggs");
	await page.getByRole("button", { name: "Add item" }).click();
	await expect(
		page.getByRole("button", { name: "eggs", exact: true }),
	).toBeVisible();
	await expect(page.getByRole("checkbox", { name: "eggs" })).not.toBeChecked();
	await expect(page.getByText("Bought (1)")).toHaveCount(0);
	await expect(
		page.getByRole("button", { name: "eggs x 2", exact: true }),
	).toHaveCount(0);

	await page.getByRole("textbox", { name: "Add item" }).fill("eggs");
	await page.getByRole("button", { name: "Add item" }).click();
	await expect(
		page.getByRole("button", { name: "eggs x 2", exact: true }),
	).toBeVisible();
});

test("edits an item on a phone-sized screen", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/shopping");
	await expect(
		page.getByRole("heading", { level: 1, name: "Shopping list" }),
	).toBeVisible();
	await page.waitForFunction(() => {
		const field = document.querySelector('input[aria-label="Add item"]');
		return Boolean(
			field && Object.keys(field).some((key) => key.startsWith("__reactFiber")),
		);
	});
	await page.getByRole("textbox", { name: "Add item" }).fill("oats");
	await page.getByRole("button", { name: "Add item" }).click();
	await expect(
		page.getByRole("button", { name: "oats", exact: true }),
	).toBeVisible();

	await page.setViewportSize({ width: 390, height: 844 });
	await expect(page.getByRole("button", { name: "Add item" })).toBeVisible();
	await expect(page.getByRole("textbox", { name: "Add item" })).toHaveCount(0);
	await page.getByRole("button", { name: "oats", exact: true }).click();
	const editor = page.getByLabel("Edit oats");
	await expect(editor).toBeVisible();
	await editor.fill("rolled oats");
	await editor.press("Enter");
	await expect(
		page.getByRole("button", { name: "rolled oats", exact: true }),
	).toBeVisible();
});

test("adds items on a phone and closes the field when it blurs", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/shopping");
	await expect(
		page.getByRole("heading", { level: 1, name: "Shopping list" }),
	).toBeVisible();
	await page.waitForFunction(() => {
		const plus = document.querySelector('button[aria-label="Add item"]');
		return Boolean(
			plus && Object.keys(plus).some((key) => key.startsWith("__reactFiber")),
		);
	});

	const plus = page.getByRole("button", { name: "Add item" });
	await expect(plus).toBeVisible();
	const plusBox = await plus.boundingBox();
	const viewport = page.viewportSize();
	expect(plusBox && plusBox.width >= 44 && plusBox.height >= 44).toBeTruthy();
	expect(
		plusBox && viewport && viewport.width - (plusBox.x + plusBox.width) < 40,
	).toBeTruthy();
	expect(plusBox && plusBox.y > 700).toBeTruthy();

	await plus.click();
	const field = page.getByRole("textbox", { name: "Add item" });
	await expect(field).toBeVisible();
	await expect(field).toBeFocused();
	await expect(page.getByRole("button", { name: "Add item" })).toHaveText("");

	await page.evaluate(() => {
		const keyboardViewport = window.visualViewport;
		if (!keyboardViewport) {
			throw new Error("visualViewport missing");
		}
		const closedHeight = keyboardViewport.height;
		Object.defineProperty(keyboardViewport, "height", {
			configurable: true,
			get: () => closedHeight - 300,
		});
		keyboardViewport.dispatchEvent(new Event("resize"));
		window.dispatchEvent(new Event("resize"));
	});
	await expect(field).toBeVisible();
	await expect(field).toBeFocused();
	await expect(
		field.locator("xpath=ancestor::div[contains(@class,'fixed')]"),
	).not.toHaveCSS("bottom", "0px");

	await page.evaluate(() => {
		const keyboardViewport = window.visualViewport;
		if (!keyboardViewport) {
			throw new Error("visualViewport missing");
		}
		Reflect.deleteProperty(keyboardViewport, "height");
		keyboardViewport.dispatchEvent(new Event("resize"));
		window.dispatchEvent(new Event("resize"));
	});
	await expect(page.getByRole("textbox", { name: "Add item" })).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Add item" })).toBeVisible();

	await plus.click();
	await expect(field).toBeVisible();
	await expect(field).toBeFocused();

	await field.fill("basil");
	await page.getByRole("button", { name: "Add item" }).click();
	await expect(
		page.getByRole("button", { name: "basil", exact: true }),
	).toBeVisible();
	await expect(field).toBeVisible();
	await expect(field).toBeFocused();

	await page.getByRole("heading", { name: "Shopping list" }).click();
	await expect(page.getByRole("textbox", { name: "Add item" })).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Add item" })).toBeVisible();

	const basil = page.getByRole("button", { name: "basil", exact: true });
	const basilBox = await basil.boundingBox();
	expect(basilBox).toBeTruthy();
	if (basilBox) {
		const startX = basilBox.x + basilBox.width / 2;
		const startY = basilBox.y + basilBox.height / 2;
		await page.mouse.move(startX, startY);
		await page.mouse.down();
		await page.mouse.move(startX - 80, startY, { steps: 8 });
		const during = await basil.boundingBox();
		expect(during && during.x < basilBox.x - 20).toBeTruthy();
		await page.mouse.up();
	}
	await expect(
		page.getByRole("button", { name: "basil", exact: true }),
	).toHaveCount(0);
});
