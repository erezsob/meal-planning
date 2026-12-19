import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Suspense } from "react";
import { SHOPPING_LIST_PATH } from "@/lib/constants";
import { useNarrowScreen } from "../components/useNarrowScreen";
import { WeekPlanView, WeekPlanViewSkeleton } from "../components/week-plan";

export const Route = createFileRoute("/")({
	component: WeekPlanPage,
});

function WeekPlanPage() {
	const narrow = useNarrowScreen();
	if (narrow) {
		return <Navigate to={SHOPPING_LIST_PATH} />;
	}

	return (
		<Suspense fallback={<WeekPlanViewSkeleton />}>
			<WeekPlanView />
		</Suspense>
	);
}
