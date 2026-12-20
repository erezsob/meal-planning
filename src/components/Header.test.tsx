import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";
import { Header } from "./Header";

vi.mock("@tanstack/react-router", () => ({
	Link: ({
		children,
		to,
		...props
	}: {
		children: React.ReactNode;
		to?: string;
		[key: string]: unknown;
	}) => (
		<a href={typeof to === "string" ? to : "#"} {...props}>
			{children}
		</a>
	),
}));

describe("Header", () => {
	it("links to the week plan and shopping list", () => {
		render(<Header />);

		expect(screen.getByRole("link", { name: "Week plan" })).toHaveAttribute(
			"href",
			"/plan",
		);
		expect(screen.getByRole("link", { name: "Shopping list" })).toHaveAttribute(
			"href",
			"/shopping",
		);
		expect(screen.getByRole("link", { name: /Sick Meals/i })).toHaveAttribute(
			"href",
			"/",
		);
	});
});
