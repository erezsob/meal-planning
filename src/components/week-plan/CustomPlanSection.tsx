import { useId, useMemo } from "react";
import { CUSTOM_PLANS_SECTION_HEADING } from "@/lib/constants";
import { grocerySourcesFromCustomPlans } from "@/lib/shoppingList";
import type { CustomPlanField } from "@/lib/weekPlan";
import type { CustomPlanRow } from "@/lib/weekPlanTypes";
import { AddToListButton } from "./AddToListButton";
import { CustomPlanCardList } from "./CustomPlanCardList";
import { buildCustomPlanRows, CustomPlanTable } from "./CustomPlanTable";
import { CustomPlanToolbar } from "./CustomPlanToolbar";

interface CustomPlanSectionProps {
	rows: CustomPlanRow[];
	onCellChange: (args: {
		index: number;
		field: CustomPlanField;
		value: string;
	}) => void;
	onRemoveRow: (index: number) => void;
	onAddRow: () => void;
	onClear: () => void;
	onNewCustomPlan: () => void;
}

/**
 * Custom plan scratch pad — named rows with dish and grocery columns
 */
export function CustomPlanSection({
	rows,
	onCellChange,
	onRemoveRow,
	onAddRow,
	onClear,
	onNewCustomPlan,
}: CustomPlanSectionProps) {
	const headingId = useId();
	const rowDescriptors = useMemo(() => buildCustomPlanRows(rows), [rows]);

	return (
		<section className="space-y-4" aria-labelledby={headingId}>
			<div className="flex flex-wrap items-start justify-between gap-2">
				<h2 id={headingId} className="text-xl font-bold text-foreground">
					{CUSTOM_PLANS_SECTION_HEADING}
				</h2>
				<AddToListButton sources={grocerySourcesFromCustomPlans({ rows })} />
			</div>

			<CustomPlanToolbar onClear={onClear} onNewCustomPlan={onNewCustomPlan} />

			<div className="hidden md:block">
				<CustomPlanTable
					rows={rowDescriptors}
					onCellChange={onCellChange}
					onRemoveRow={onRemoveRow}
					onAddRow={onAddRow}
				/>
			</div>

			<div className="md:hidden">
				<CustomPlanCardList
					rows={rowDescriptors}
					onCellChange={onCellChange}
					onRemoveRow={onRemoveRow}
					onAddRow={onAddRow}
				/>
			</div>
		</section>
	);
}
