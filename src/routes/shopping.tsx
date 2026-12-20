import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import {
	ShoppingListView,
	ShoppingListViewSkeleton,
} from "../components/shopping-list";

export const Route = createFileRoute("/shopping")({
	component: ShoppingListPage,
});

function ShoppingListPage() {
	return (
		<Suspense fallback={<ShoppingListViewSkeleton />}>
			<ShoppingListView />
		</Suspense>
	);
}
