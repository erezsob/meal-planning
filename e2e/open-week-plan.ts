import { expect, type Page } from "@playwright/test";

/** SSR paints the week plan before React attaches cell handlers. */
export async function openHydratedWeekPlan(page: Page): Promise<void> {
	await page.goto("/");
	await expect(
		page.getByRole("heading", { level: 1, name: "Weekly plan", exact: true }),
	).toBeVisible();
	await page.waitForFunction(() => {
		const field = document.querySelector("[data-week-plan-field]");
		return Boolean(
			field && Object.keys(field).some((key) => key.startsWith("__reactFiber")),
		);
	});
}
