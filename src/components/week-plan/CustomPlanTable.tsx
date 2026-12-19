import { Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/lib/components/button";
import { CUSTOM_PLAN_TABLE_FIELD_COLUMNS } from "@/lib/constants";
import type { CustomPlanField } from "@/lib/weekPlan";
import type { CustomPlanRow } from "@/lib/weekPlanTypes";
import {
	PlanTable,
	PlanTableBody,
	PlanTableCell,
	PlanTableEditorCell,
	PlanTableHead,
	PlanTableHeadCell,
} from "./PlanTable";
import { WeekPlanCellEditor } from "./WeekPlanCellEditor";
import { usePlanTableSelection } from "./usePlanTableSelection";

const customFieldId = (rowId: string, field: CustomPlanField) =>
	`${rowId}:${field}`;

export interface CustomPlanRowDescriptor {
	id: string;
	index: number;
	category: string;
	dish: string;
	grocery: string;
}

/** Build row descriptors for custom plan rendering */
export function buildCustomPlanRows(
	rows: CustomPlanRow[],
): CustomPlanRowDescriptor[] {
	return rows.map((row, index) => ({
		id: `custom-plan-${index}`,
		index,
		category: row.category,
		dish: row.dish,
		grocery: row.grocery,
	}));
}

interface CustomPlanTableProps {
	rows: CustomPlanRowDescriptor[];
	onCellChange: (args: {
		index: number;
		field: CustomPlanField;
		value: string;
	}) => void;
	onRemoveRow: (index: number) => void;
	onAddRow: () => void;
}

function rowLabel(row: CustomPlanRowDescriptor): string {
	return row.category.trim() || "Custom plan";
}

/**
 * Desktop custom plan table — Name | Dish | Grocery List
 */
export function CustomPlanTable({
	rows,
	onCellChange,
	onRemoveRow,
	onAddRow,
}: CustomPlanTableProps) {
	const fieldIds = useMemo(
		() =>
			rows.flatMap((row) => [
				customFieldId(row.id, "category"),
				customFieldId(row.id, "dish"),
				customFieldId(row.id, "grocery"),
			]),
		[rows],
	);
	const selection = usePlanTableSelection({
		fieldIds,
		columnCount: CUSTOM_PLAN_TABLE_FIELD_COLUMNS,
		getValue: (fieldId) => {
			const row = rows.find((entry) => fieldId.startsWith(`${entry.id}:`));
			if (!row) return "";
			if (fieldId.endsWith(":category")) return row.category;
			if (fieldId.endsWith(":grocery")) return row.grocery;
			return row.dish;
		},
		onChange: (fieldId, value) => {
			const row = rows.find((entry) => fieldId.startsWith(`${entry.id}:`));
			if (!row) return;
			const field = fieldId.endsWith(":category")
				? "category"
				: fieldId.endsWith(":grocery")
					? "grocery"
					: "dish";
			onCellChange({ index: row.index, field, value });
		},
	});

	return (
		<div className="space-y-3">
			<div ref={selection.rootRef} onKeyDown={selection.onKeyDown}>
				<PlanTable>
					<PlanTableHead>
						<PlanTableHeadCell className="w-36">Name</PlanTableHeadCell>
						<PlanTableHeadCell className="w-2/5 max-w-0">
							Dish
						</PlanTableHeadCell>
						<PlanTableHeadCell className="w-2/5 max-w-0">
							Grocery List
						</PlanTableHeadCell>
						<PlanTableHeadCell className="w-10">
							<span className="sr-only">Actions</span>
						</PlanTableHeadCell>
					</PlanTableHead>
					<PlanTableBody>
						{rows.map((row) => (
							<tr key={row.id}>
								<PlanTableEditorCell
									selected={
										selection.selectedId === customFieldId(row.id, "category")
									}
								>
									<WeekPlanCellEditor
										embedded
										minRows={1}
										fieldId={customFieldId(row.id, "category")}
										label={`${rowLabel(row)} name`}
										value={row.category}
										onSelect={() =>
											selection.selectField(customFieldId(row.id, "category"))
										}
										onChange={(value) =>
											onCellChange({
												index: row.index,
												field: "category",
												value,
											})
										}
									/>
								</PlanTableEditorCell>
								<PlanTableEditorCell
									selected={
										selection.selectedId === customFieldId(row.id, "dish")
									}
								>
									<WeekPlanCellEditor
										embedded
										fieldId={customFieldId(row.id, "dish")}
										label={`${rowLabel(row)} dish`}
										value={row.dish}
										onSelect={() =>
											selection.selectField(customFieldId(row.id, "dish"))
										}
										onChange={(value) =>
											onCellChange({ index: row.index, field: "dish", value })
										}
									/>
								</PlanTableEditorCell>
								<PlanTableEditorCell
									selected={
										selection.selectedId === customFieldId(row.id, "grocery")
									}
								>
									<WeekPlanCellEditor
										embedded
										fieldId={customFieldId(row.id, "grocery")}
										label={`${rowLabel(row)} grocery list`}
										value={row.grocery}
										onSelect={() =>
											selection.selectField(customFieldId(row.id, "grocery"))
										}
										onChange={(value) =>
											onCellChange({
												index: row.index,
												field: "grocery",
												value,
											})
										}
									/>
								</PlanTableEditorCell>
								<PlanTableCell className="align-top">
									<Button
										type="button"
										variant="ghost"
										size="icon"
										aria-label="Remove custom plan row"
										onClick={() => onRemoveRow(row.index)}
									>
										<Trash2 size={16} />
									</Button>
								</PlanTableCell>
							</tr>
						))}
					</PlanTableBody>
				</PlanTable>
			</div>

			<Button type="button" variant="outline" size="sm" onClick={onAddRow}>
				<Plus size={16} />
				Add row
			</Button>
		</div>
	);
}
