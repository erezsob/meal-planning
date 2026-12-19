import { Link } from "@tanstack/react-router";

/**
 * App header with the product brand linking back to the week plan.
 */
export function Header() {
	return (
		<header className="sticky top-0 z-40 p-4 flex items-center justify-between bg-card text-foreground shadow-lg border-b">
			<Link to="/" className="flex items-center gap-2">
				<span className="text-2xl">🍽️</span>
				<span className="text-xl font-semibold hidden sm:inline">
					Sick Meals
				</span>
			</Link>
		</header>
	);
}
