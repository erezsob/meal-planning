import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { WeekPlanView, WeekPlanViewSkeleton } from "../components/week-plan";

export const Route = createFileRoute("/plan")({
	component: PlanPage,
});

function PlanPage() {
	return (
		<Suspense fallback={<WeekPlanViewSkeleton />}>
			<WeekPlanView />
		</Suspense>
	);
}
