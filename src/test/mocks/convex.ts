import type { Id } from "convex/_generated/dataModel";

/**
 * Mock factory for planSections document ids in tests.
 */
export function mockPlanSectionId(
	id: string = "plan-section-1",
): Id<"planSections"> {
	return id as Id<"planSections">;
}
