/**
 * Hardcoded household ID for MVP (no auth)
 */
export const HOUSEHOLD_ID = "household-1";

/** Delay before showing the week-plan link hover tooltip */
export const LINK_TOOLTIP_DELAY_MS = 400;

/** Dish + grocery fields on a desktop week plan line */
export const WEEK_PLAN_TABLE_FIELD_COLUMNS = 2;

/** Name + dish + grocery fields on a desktop custom plan line */
export const CUSTOM_PLAN_TABLE_FIELD_COLUMNS = 3;

/** Attribute that identifies a selectable desktop plan field */
export const WEEK_PLAN_FIELD_ATTR = "data-week-plan-field";

/** planSections.section discriminator for the main week grid */
export const MAIN_PLAN_SECTION = "main" as const;

/** planSections.section discriminator for custom plan rows */
export const CUSTOM_PLANS_SECTION = "custom-plans" as const;

/** planSections.status discriminator for archived rows */
export const ARCHIVED_PLAN_STATUS = "archived" as const;

/** stackRank for the upper "This week" main grid on home */
export const MAIN_STACK_RANK_THIS_WEEK = 0 as const;

/** stackRank for the lower "Previous week" main grid on home */
export const MAIN_STACK_RANK_PREVIOUS_WEEK = 1 as const;

/** Labels for stacked main-grid sections on the home page */
export const MAIN_PLAN_LABELS = {
	THIS_WEEK: "This week",
	PREVIOUS_WEEK: "Previous week",
} as const;

/** Section heading for the custom plans scratch pad on the home page */
export const CUSTOM_PLANS_SECTION_HEADING = "Custom plans" as const;

/** User-facing error when a plan section save fails */
export const PLAN_SECTION_SAVE_ERROR = "Could not save plan";

/** User-facing error when "New weekly plan" fails */
export const NEW_WEEKLY_PLAN_ERROR = "Could not create weekly plan";

/** User-facing error when clearing the upper weekly plan fails */
export const CLEAR_MAIN_PLAN_ERROR = "Could not clear weekly plan";

/** User-facing error when archiving Previous week fails */
export const ARCHIVE_PREVIOUS_WEEK_ERROR = "Could not archive previous week";

/** User-facing error when "New custom plan" fails */
export const NEW_CUSTOM_PLAN_ERROR = "Could not create custom plan";

/** Labels used by the archived plans list and detail views */
export const ARCHIVED_PLAN_LABELS = {
	pastPlans: "Past plans",
	weeklyPlan: "Weekly plan",
	customPlan: "Custom plan",
	readOnlyArchive: "Read-only archive",
	backToPastPlans: "Back to past plans",
	archive: "Archive",
} as const;

/** Confirm dialog copy for manually archiving Previous week */
export const ARCHIVE_PREVIOUS_WEEK_DIALOG = {
	title: "Archive Previous week?",
	description:
		"This moves Previous week to Past plans. This week stays on the page.",
	confirm: ARCHIVED_PLAN_LABELS.archive,
	cancel: "Cancel",
} as const;

/** Empty-state messages used by archived plan tabs */
export const ARCHIVED_PLAN_EMPTY_MESSAGES = {
	weekly: "No archived weekly plans.",
	custom: "No archived custom plans.",
} as const;

/** Tailwind `md` breakpoint used by week-plan cards versus the table */
export const NARROW_SCREEN_MEDIA_QUERY = "(max-width: 767px)";

/** Shopping list route */
export const SHOPPING_LIST_PATH = "/shopping" as const;

/** User-facing error when a shopping-list save fails */
export const SHOPPING_LIST_SAVE_ERROR = "Could not save shopping list";

/** Labels for shopping list and header navigation */
export const SHOPPING_LIST_LABELS = {
	shoppingList: "Shopping list",
	weekPlan: "Week plan",
	addItem: "Add item",
	addToList: "Add to list",
	confirmAdd: "Add checked items",
	cancel: "Cancel",
	bought: "Bought",
	deleteItem: "Delete",
	reorder: "Reorder",
} as const;

/** History state key so Android back closes the phone add input */
export const SHOPPING_INPUT_HISTORY_KEY = "shoppingInput";

/** Horizontal swipe distance that counts as delete or count bump */
export const SHOPPING_SWIPE_THRESHOLD_PX = 56;

/** Horizontal movement that counts as a swipe rather than a tap */
export const SHOPPING_SWIPE_START_PX = 6;

/** Duration of shopping-list add and check motion */
export const SHOPPING_ROW_MOTION_MS = 200;

/**
 * visualViewport shrink, in CSS pixels, that counts as an on-screen keyboard.
 * Smaller changes come from browser chrome, not the keyboard.
 * Compared against both the layout-to-visual gap and the drop from the
 * closed viewport height, so a layout resize with the keyboard still counts.
 */
export const SHOPPING_KEYBOARD_INSET_OPEN_PX = 120;

/** Scale applied to the shopping row that is following the pointer */
export const SHOPPING_DRAG_SCALE = 1.02;

/** Media query that disables shopping-list motion */
export const REDUCED_MOTION_MEDIA_QUERY = "(prefers-reduced-motion: reduce)";
