import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/lib/components/button";
import { SHOPPING_LIST_LABELS, SHOPPING_LIST_PATH } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useNarrowScreen } from "./useNarrowScreen";

/**
 * App header with brand home link and week-plan / shopping-list navigation.
 */
export function Header() {
	const narrow = useNarrowScreen();
	const homeTo = narrow ? SHOPPING_LIST_PATH : "/";

	return (
		<header className="sticky top-0 z-40 p-4 flex items-center justify-between bg-card text-foreground shadow-lg border-b">
			<Link to={homeTo} className="flex items-center gap-2">
				<span className="text-2xl">🍽️</span>
				<span className="text-xl font-semibold hidden sm:inline">
					Sick Meals
				</span>
			</Link>
			<nav className="flex items-center gap-2">
				<Link
					to="/plan"
					className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
				>
					{SHOPPING_LIST_LABELS.weekPlan}
				</Link>
				<Link
					to={SHOPPING_LIST_PATH}
					className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
				>
					{SHOPPING_LIST_LABELS.shoppingList}
				</Link>
			</nav>
		</header>
	);
}
