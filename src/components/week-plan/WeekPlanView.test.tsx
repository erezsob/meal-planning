import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { Suspense } from "react";
import type { Mock } from "vite-plus/test";
import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vite-plus/test";
import {
	ARCHIVE_PREVIOUS_WEEK_DIALOG,
	CUSTOM_PLANS_SECTION_HEADING,
} from "@/lib/constants";
import {
	createDefaultCustomPlansContent,
	createDefaultMainGridContent,
	DEFAULT_BACKLOG_ROW_COUNT,
	DEFAULT_CUSTOM_PLAN_ROW_COUNT,
	WEEK_PLAN_SAVE_DEBOUNCE_MS,
} from "@/lib/weekPlanTypes";
import { mockPlanSectionId } from "@/test/mocks/convex";
import { TestWrapper } from "@/test/utils";
import { WeekPlanView } from "./WeekPlanView";

const mockEnsureHome = vi.fn();
const mockSaveMain = vi.fn().mockResolvedValue(undefined);
const mockClearMainTop = vi.fn().mockResolvedValue(undefined);
const mockSaveCustomPlans = vi.fn().mockResolvedValue(undefined);
const mockArchiveAndCreateNewMain = vi.fn();
const mockArchiveAndCreateNewCustomPlans = vi.fn();
const mockArchivePreviousWeekMain = vi.fn();
const mockAddShoppingTexts = vi.fn().mockResolvedValue([]);
let shoppingItems: Array<{
	id: string;
	name: string;
	count: number;
	checked: boolean;
}> = [];

const mainId = mockPlanSectionId("plan-main-1");
const previousMainId = mockPlanSectionId("plan-main-2");
const customPlansId = mockPlanSectionId("plan-custom-plans-1");

const singleGridHome = {
	mainGrids: [
		{
			id: mainId,
			content: createDefaultMainGridContent(),
			createdAt: 1_700_000_000_000,
			updatedAt: 1_700_000_000_000,
		},
	],
	customPlans: {
		id: customPlansId,
		content: createDefaultCustomPlansContent(),
		createdAt: 1_700_000_000_000,
		updatedAt: 1_700_000_000_000,
	},
};

const stackedGridHome = {
	mainGrids: [
		{
			id: mainId,
			content: createDefaultMainGridContent(),
			createdAt: 1_735_689_600_000,
			updatedAt: 1_735_689_600_000,
		},
		{
			id: previousMainId,
			content: {
				...createDefaultMainGridContent(),
				weekdays: {
					...createDefaultMainGridContent().weekdays,
					saturday: { dish: "Old ribs", grocery: "" },
				},
			},
			createdAt: 1_700_000_000_000,
			updatedAt: 1_700_000_000_000,
		},
	],
	customPlans: singleGridHome.customPlans,
};

let homeData: typeof singleGridHome | typeof stackedGridHome = singleGridHome;

vi.mock("convex/react", () => ({
	useMutation: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
	Link: ({
		children,
		...props
	}: {
		children: React.ReactNode;
		[key: string]: unknown;
	}) => <a {...props}>{children}</a>,
}));

vi.mock("convex/_generated/api", () => ({
	api: {
		planSections: {
			ensureHome: "planSections:ensureHome",
			saveMain: "planSections:saveMain",
			clearMainTop: "planSections:clearMainTop",
			saveCustomPlans: "planSections:saveCustomPlans",
			archiveAndCreateNewMain: "planSections:archiveAndCreateNewMain",
			archiveAndCreateNewCustomPlans:
				"planSections:archiveAndCreateNewCustomPlans",
			archivePreviousWeekMain: "planSections:archivePreviousWeekMain",
		},
		shoppingList: {
			get: "shoppingList:get",
			addTexts: "shoppingList:addTexts",
			setChecked: "shoppingList:setChecked",
			editItem: "shoppingList:editItem",
			deleteItem: "shoppingList:deleteItem",
			bumpCount: "shoppingList:bumpCount",
			reorder: "shoppingList:reorder",
		},
	},
}));

vi.mock("@convex-dev/react-query", () => ({
	convexQuery: vi.fn((reference: string) => ({
		queryKey:
			reference === "shoppingList:get"
				? ["shoppingList", "get"]
				: ["planSections", "getHome"],
		queryFn: async () =>
			reference === "shoppingList:get" ? shoppingItems : singleGridHome,
	})),
}));

vi.mock("@tanstack/react-query", async () => {
	const actual = await vi.importActual("@tanstack/react-query");
	return {
		...actual,
		useSuspenseQuery: vi.fn((options?: { queryKey?: string[] }) => ({
			data:
				options?.queryKey?.[0] === "shoppingList" ? shoppingItems : homeData,
		})),
	};
});

import { useSuspenseQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";

const renderView = () =>
	render(
		<TestWrapper>
			<Suspense fallback={<div>Loading...</div>}>
				<WeekPlanView />
			</Suspense>
		</TestWrapper>,
	);

describe("WeekPlanView", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		shoppingItems = [];
		homeData = singleGridHome;
		mockAddShoppingTexts.mockResolvedValue([]);
		mockEnsureHome.mockResolvedValue(singleGridHome);
		mockSaveMain.mockResolvedValue(undefined);
		mockSaveCustomPlans.mockResolvedValue(undefined);
		mockArchiveAndCreateNewMain.mockResolvedValue(stackedGridHome);
		mockArchiveAndCreateNewCustomPlans.mockResolvedValue({
			...singleGridHome,
			customPlans: {
				id: mockPlanSectionId("plan-custom-plans-2"),
				content: createDefaultCustomPlansContent(),
				createdAt: 1_735_689_600_000,
				updatedAt: 1_735_689_600_000,
			},
		});
		mockArchivePreviousWeekMain.mockResolvedValue(singleGridHome);
		(useSuspenseQuery as Mock).mockImplementation(
			(options?: { queryKey?: string[] }) => ({
				data:
					options?.queryKey?.[0] === "shoppingList" ? shoppingItems : homeData,
			}),
		);
		(useMutation as Mock).mockImplementation((reference: string) => {
			if (reference === "planSections:ensureHome") {
				return mockEnsureHome;
			}
			if (reference === "shoppingList:addTexts") {
				return mockAddShoppingTexts;
			}
			if (reference === "planSections:saveMain") {
				return mockSaveMain;
			}
			if (reference === "planSections:clearMainTop") {
				return mockClearMainTop;
			}
			if (reference === "planSections:saveCustomPlans") {
				return mockSaveCustomPlans;
			}
			if (reference === "planSections:archiveAndCreateNewMain") {
				return mockArchiveAndCreateNewMain;
			}
			if (reference === "planSections:archiveAndCreateNewCustomPlans") {
				return mockArchiveAndCreateNewCustomPlans;
			}
			if (reference === "planSections:archivePreviousWeekMain") {
				return mockArchivePreviousWeekMain;
			}
			return vi.fn();
		});
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("renders the page heading", () => {
		renderView();

		expect(
			screen.getByRole("heading", { level: 1, name: "Weekly plan" }),
		).toBeInTheDocument();
	});

	it("renders weekday rows and weekly rows", () => {
		renderView();

		expect(screen.getAllByText("Saturday").length).toBeGreaterThan(0);
		expect(screen.getAllByText("Friday").length).toBeGreaterThan(0);
		expect(screen.getAllByText("Weekly lunch").length).toBeGreaterThan(0);
		expect(screen.getAllByText("Weekly breakfast").length).toBeGreaterThan(0);
	});

	it("renders default backlog rows", () => {
		renderView();
		const backlogEditors = screen.getAllByRole("button", {
			name: /Backlog dish/i,
		});
		expect(backlogEditors.length).toBeGreaterThanOrEqual(
			DEFAULT_BACKLOG_ROW_COUNT,
		);
	});

	it("adds a backlog row", () => {
		renderView();
		const addButtons = screen.getAllByRole("button", { name: /^Add row$/i });
		fireEvent.click(addButtons[0]);

		const backlogEditors = screen.getAllByRole("button", {
			name: /Backlog dish/i,
		});
		expect(backlogEditors.length).toBeGreaterThanOrEqual(
			DEFAULT_BACKLOG_ROW_COUNT + 1,
		);
	});

	it("renders custom plan section", () => {
		renderView();

		expect(
			screen.getByRole("heading", { name: CUSTOM_PLANS_SECTION_HEADING }),
		).toBeInTheDocument();
		expect(
			screen.getAllByRole("button", { name: /Custom plan name/i }).length,
		).toBeGreaterThanOrEqual(DEFAULT_CUSTOM_PLAN_ROW_COUNT);
	});

	it("adds a custom plan row", () => {
		renderView();
		const addButtons = screen.getAllByRole("button", { name: /^Add row$/i });
		fireEvent.click(addButtons[addButtons.length - 1]);

		expect(
			screen.getAllByRole("button", { name: /Custom plan name/i }).length,
		).toBeGreaterThanOrEqual(DEFAULT_CUSTOM_PLAN_ROW_COUNT + 1);
	});

	it("opens clear custom plan confirmation", () => {
		renderView();
		fireEvent.click(screen.getByRole("button", { name: /Clear custom plan/i }));

		expect(
			screen.getByRole("heading", { name: /Are you sure\?/i }),
		).toBeInTheDocument();
	});

	it("clears custom plan without clearing main plan", async () => {
		renderView();

		const customPlanDishButtons = screen.getAllByRole("button", {
			name: /Custom plan dish/i,
		});
		fireEvent.click(customPlanDishButtons[0]);
		fireEvent.keyDown(customPlanDishButtons[0], { key: "Enter" });
		fireEvent.change(screen.getAllByLabelText(/Custom plan dish/i)[0], {
			target: { value: "Sourdough" },
		});

		mockSaveCustomPlans.mockClear();

		fireEvent.click(screen.getByRole("button", { name: /Clear custom plan/i }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /Clear custom plan/i,
			}),
		);

		await waitFor(() => {
			expect(mockSaveCustomPlans).toHaveBeenCalledWith({
				id: customPlansId,
				content: createDefaultCustomPlansContent(),
			});
		});
		expect(mockSaveMain).not.toHaveBeenCalled();
	});

	it("opens clear plan confirmation", () => {
		renderView();
		fireEvent.click(screen.getByRole("button", { name: /Clear plan/i }));

		expect(
			screen.getByRole("heading", { name: /Clear plan\?/i }),
		).toBeInTheDocument();
	});

	it("saves cleared top main plan to Convex", async () => {
		renderView();
		fireEvent.click(screen.getByRole("button", { name: /Clear plan/i }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /Clear plan/i,
			}),
		);

		await waitFor(() => {
			expect(mockClearMainTop).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});
		expect(mockSaveCustomPlans).not.toHaveBeenCalled();
	});

	it("saves cell edit to Convex after debounce", async () => {
		vi.useFakeTimers();
		renderView();

		const dishButtons = screen.getAllByRole("button", {
			name: /Saturday dish/i,
		});
		fireEvent.click(dishButtons[0]);
		fireEvent.keyDown(dishButtons[0], { key: "Enter" });
		fireEvent.change(screen.getAllByLabelText("Saturday dish")[0], {
			target: { value: "Ribs" },
		});

		expect(mockSaveMain).not.toHaveBeenCalled();

		await vi.advanceTimersByTimeAsync(WEEK_PLAN_SAVE_DEBOUNCE_MS);

		expect(mockSaveMain).toHaveBeenCalledWith({
			id: mainId,
			content: expect.objectContaining({
				weekdays: expect.objectContaining({
					saturday: { dish: "Ribs", grocery: "" },
				}),
			}),
		});
		expect(mockSaveCustomPlans).not.toHaveBeenCalled();
	});

	it("shows an error when save fails", async () => {
		mockClearMainTop.mockRejectedValue(new Error("Network error"));
		renderView();

		fireEvent.click(screen.getByRole("button", { name: /Clear plan/i }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /Clear plan/i,
			}),
		);

		expect(await screen.findByRole("alert")).toHaveTextContent("Network error");
	});

	it("renders two stacked main grids with headings and dates", () => {
		homeData = stackedGridHome;
		renderView();

		expect(
			screen.getByRole("heading", { name: "This week" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("heading", { name: "Previous week" }),
		).toBeInTheDocument();
		expect(screen.getByText("Jan 1, 2025")).toBeInTheDocument();
		expect(screen.getByText("Nov 14, 2023")).toBeInTheDocument();
	});

	it("hides Archive when Previous week is absent", () => {
		renderView();

		expect(
			screen.queryByRole("button", { name: /^Archive$/i }),
		).not.toBeInTheDocument();
	});

	it("shows Archive on Previous week when two grids are stacked", () => {
		homeData = stackedGridHome;
		renderView();

		const previousWeekSection = screen
			.getByRole("heading", { name: "Previous week" })
			.closest("section") as HTMLElement;

		expect(
			within(previousWeekSection).getByRole("button", { name: /^Archive$/i }),
		).toBeInTheDocument();
		expect(
			within(
				screen
					.getByRole("heading", { name: "This week" })
					.closest("section") as HTMLElement,
			).queryByRole("button", { name: /^Archive$/i }),
		).not.toBeInTheDocument();
	});

	it("does not archive when Archive confirm is cancelled", async () => {
		homeData = stackedGridHome;
		renderView();

		const previousWeekSection = screen
			.getByRole("heading", { name: "Previous week" })
			.closest("section") as HTMLElement;

		fireEvent.click(
			within(previousWeekSection).getByRole("button", { name: /^Archive$/i }),
		);

		const dialog = screen.getByRole("dialog");
		expect(
			within(dialog).getByRole("heading", {
				name: ARCHIVE_PREVIOUS_WEEK_DIALOG.title,
			}),
		).toBeInTheDocument();
		expect(
			within(dialog).getByText(ARCHIVE_PREVIOUS_WEEK_DIALOG.description),
		).toBeInTheDocument();
		expect(
			within(dialog).getByRole("button", {
				name: ARCHIVE_PREVIOUS_WEEK_DIALOG.confirm,
			}),
		).toBeInTheDocument();

		fireEvent.click(
			within(dialog).getByRole("button", {
				name: ARCHIVE_PREVIOUS_WEEK_DIALOG.cancel,
			}),
		);

		expect(mockArchivePreviousWeekMain).not.toHaveBeenCalled();
		expect(
			screen.getByRole("heading", { name: "Previous week" }),
		).toBeInTheDocument();
	});

	it("flushes pending Previous week edits before archiving", async () => {
		homeData = stackedGridHome;
		renderView();

		const previousWeekSection = screen
			.getByRole("heading", { name: "Previous week" })
			.closest("section") as HTMLElement;

		const previousSaturday = within(previousWeekSection).getAllByRole(
			"button",
			{
				name: /Saturday dish/i,
			},
		)[0];
		fireEvent.click(previousSaturday);
		fireEvent.keyDown(previousSaturday, { key: "Enter" });
		fireEvent.change(
			within(previousWeekSection).getAllByLabelText("Saturday dish")[0],
			{
				target: { value: "Flushed ribs" },
			},
		);

		fireEvent.click(
			within(previousWeekSection).getByRole("button", { name: /^Archive$/i }),
		);
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /^Archive$/i,
			}),
		);

		await waitFor(() => {
			expect(mockSaveMain).toHaveBeenCalledWith({
				id: previousMainId,
				content: expect.objectContaining({
					weekdays: expect.objectContaining({
						saturday: { dish: "Flushed ribs", grocery: "" },
					}),
				}),
			});
		});
		await waitFor(() => {
			expect(mockArchivePreviousWeekMain).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});
		expect(mockSaveMain.mock.invocationCallOrder[0]).toBeLessThan(
			mockArchivePreviousWeekMain.mock.invocationCallOrder[0],
		);
	});

	it("archives Previous week when Archive is confirmed", async () => {
		homeData = stackedGridHome;
		const { unmount } = renderView();

		const previousWeekSection = screen
			.getByRole("heading", { name: "Previous week" })
			.closest("section") as HTMLElement;

		fireEvent.click(
			within(previousWeekSection).getByRole("button", { name: /^Archive$/i }),
		);
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /^Archive$/i,
			}),
		);

		await waitFor(() => {
			expect(mockArchivePreviousWeekMain).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});

		unmount();
		homeData = singleGridHome;
		renderView();

		expect(
			screen.getByRole("heading", { name: "This week" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("heading", { name: "Previous week" }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: /^Archive$/i }),
		).not.toBeInTheDocument();
	});

	it("runs New weekly plan after confirming Archive on stacked grids", async () => {
		homeData = stackedGridHome;
		const { unmount } = renderView();

		const previousWeekSection = screen
			.getByRole("heading", { name: "Previous week" })
			.closest("section") as HTMLElement;

		fireEvent.click(
			within(previousWeekSection).getByRole("button", { name: /^Archive$/i }),
		);
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /^Archive$/i,
			}),
		);

		await waitFor(() => {
			expect(mockArchivePreviousWeekMain).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});

		unmount();
		mockArchiveAndCreateNewMain.mockClear();
		homeData = singleGridHome;
		renderView();

		fireEvent.click(screen.getByRole("button", { name: /^New weekly plan$/i }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /New weekly plan/i,
			}),
		);

		await waitFor(() => {
			expect(mockArchiveAndCreateNewMain).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});
	});

	it("clears only the upper grid when two grids are stacked", async () => {
		homeData = stackedGridHome;
		renderView();

		fireEvent.click(screen.getByRole("button", { name: /Clear plan/i }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /Clear plan/i,
			}),
		);

		await waitFor(() => {
			expect(mockClearMainTop).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});
		expect(mockSaveMain).not.toHaveBeenCalled();
		expect(
			within(
				screen
					.getByRole("heading", { name: "Previous week" })
					.closest("section") as HTMLElement,
			).getAllByText("Old ribs").length,
		).toBeGreaterThan(0);
	});

	it("calls archiveAndCreateNewMain when confirming new weekly plan", async () => {
		renderView();

		fireEvent.click(screen.getByRole("button", { name: /^New weekly plan$/i }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /New weekly plan/i,
			}),
		);

		await waitFor(() => {
			expect(mockArchiveAndCreateNewMain).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});
	});

	it("calls archiveAndCreateNewCustomPlans when confirming new custom plan", async () => {
		renderView();

		const newCustomPlanButtons = screen.getAllByRole("button", {
			name: /^New custom plan$/i,
		});
		fireEvent.click(newCustomPlanButtons[newCustomPlanButtons.length - 1]);
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /New custom plan/i,
			}),
		);

		await waitFor(() => {
			expect(mockArchiveAndCreateNewCustomPlans).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});
	});

	it("adds backlog rows independently in stacked grids", () => {
		homeData = stackedGridHome;
		renderView();

		const previousWeekSection = screen
			.getByRole("heading", { name: "Previous week" })
			.closest("section");

		const addButtons = within(previousWeekSection as HTMLElement).getAllByRole(
			"button",
			{
				name: /^Add row$/i,
			},
		);
		fireEvent.click(addButtons[0]);

		const backlogEditors = within(
			previousWeekSection as HTMLElement,
		).getAllByRole("button", {
			name: /Backlog dish/i,
		});
		expect(backlogEditors.length).toBeGreaterThanOrEqual(
			DEFAULT_BACKLOG_ROW_COUNT + 1,
		);
	});

	it("saves edits to stacked grids independently", async () => {
		vi.useFakeTimers();
		homeData = stackedGridHome;
		renderView();

		const thisWeekSection = screen
			.getByRole("heading", { name: "This week" })
			.closest("section");
		const previousWeekSection = screen
			.getByRole("heading", { name: "Previous week" })
			.closest("section");

		expect(thisWeekSection).not.toBeNull();
		expect(previousWeekSection).not.toBeNull();

		const topSaturdayButton = within(
			thisWeekSection as HTMLElement,
		).getAllByRole("button", {
			name: /Saturday dish/i,
		})[0];
		fireEvent.click(topSaturdayButton);
		fireEvent.keyDown(topSaturdayButton, { key: "Enter" });
		fireEvent.change(
			within(thisWeekSection as HTMLElement).getAllByLabelText(
				"Saturday dish",
			)[0],
			{
				target: { value: "New ribs" },
			},
		);

		await vi.advanceTimersByTimeAsync(WEEK_PLAN_SAVE_DEBOUNCE_MS);

		expect(mockSaveMain).toHaveBeenCalledWith({
			id: mainId,
			content: expect.objectContaining({
				weekdays: expect.objectContaining({
					saturday: { dish: "New ribs", grocery: "" },
				}),
			}),
		});

		mockSaveMain.mockClear();

		const previousSaturdayButton = within(
			previousWeekSection as HTMLElement,
		).getAllByRole("button", { name: /Saturday dish/i })[0];
		fireEvent.click(previousSaturdayButton);
		fireEvent.keyDown(previousSaturdayButton, { key: "Enter" });
		fireEvent.change(
			within(previousWeekSection as HTMLElement).getAllByLabelText(
				"Saturday dish",
			)[0],
			{ target: { value: "Updated old ribs" } },
		);

		await vi.advanceTimersByTimeAsync(WEEK_PLAN_SAVE_DEBOUNCE_MS);

		expect(mockSaveMain).toHaveBeenCalledWith({
			id: previousMainId,
			content: expect.objectContaining({
				weekdays: expect.objectContaining({
					saturday: { dish: "Updated old ribs", grocery: "" },
				}),
			}),
		});
	});

	it("archives oldest grid on third new weekly plan", async () => {
		homeData = stackedGridHome;
		const { unmount } = renderView();

		fireEvent.click(screen.getByRole("button", { name: /^New weekly plan$/i }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: /New weekly plan/i,
			}),
		);

		await waitFor(() => {
			expect(mockArchiveAndCreateNewMain).toHaveBeenCalledWith({
				householdId: "household-1",
			});
		});

		unmount();

		homeData = {
			mainGrids: [
				{
					id: mockPlanSectionId("plan-main-3"),
					content: createDefaultMainGridContent(),
					createdAt: 1_740_000_000_000,
					updatedAt: 1_740_000_000_000,
				},
				{
					id: mainId,
					content: createDefaultMainGridContent(),
					createdAt: 1_735_689_600_000,
					updatedAt: 1_735_689_600_000,
				},
			],
			customPlans: singleGridHome.customPlans,
		};

		renderView();

		expect(screen.getAllByRole("heading", { name: "This week" })).toHaveLength(
			1,
		);
		expect(
			screen.getAllByRole("heading", { name: "Previous week" }),
		).toHaveLength(1);
		expect(screen.queryByText("Old ribs")).not.toBeInTheDocument();
	});

	const tableIn = (sectionName: string) =>
		within(screen.getByRole("region", { name: sectionName })).getByRole(
			"table",
		);

	it("selects a This week field on click without opening the editor", () => {
		renderView();
		const table = tableIn("This week");
		fireEvent.click(
			within(table).getByRole("button", { name: "Saturday dish (empty)" }),
		);

		expect(
			within(table).queryByRole("textbox", { name: "Saturday dish" }),
		).not.toBeInTheDocument();
		expect(
			within(table).getByRole("button", { name: "Saturday dish (empty)" }),
		).toHaveFocus();
	});

	it("opens the editor from a selected field with double-click", () => {
		renderView();
		const table = tableIn("This week");
		const field = within(table).getByRole("button", {
			name: "Saturday dish (empty)",
		});
		fireEvent.click(field);
		fireEvent.doubleClick(field);
		expect(
			within(table).getByRole("textbox", { name: "Saturday dish" }),
		).toBeInTheDocument();
	});

	it("opens the editor from a selected field with F2", () => {
		renderView();
		const table = tableIn("This week");
		const field = within(table).getByRole("button", {
			name: "Saturday dish (empty)",
		});
		fireEvent.click(field);
		fireEvent.keyDown(field, { key: "F2" });
		expect(
			within(table).getByRole("textbox", { name: "Saturday dish" }),
		).toBeInTheDocument();
	});

	it("opens the editor from a selected field with Enter", () => {
		renderView();
		const table = tableIn("This week");
		const field = within(table).getByRole("button", {
			name: "Saturday dish (empty)",
		});
		fireEvent.click(field);
		fireEvent.keyDown(field, { key: "Enter" });

		expect(
			within(table).getByRole("textbox", { name: "Saturday dish" }),
		).toBeInTheDocument();
	});

	it("starts editing a selected field when typing", () => {
		renderView();
		const table = tableIn("This week");
		const field = within(table).getByRole("button", {
			name: "Saturday dish (empty)",
		});
		fireEvent.click(field);
		fireEvent.keyDown(field, { key: "P" });

		expect(
			within(table).getByRole("textbox", { name: "Saturday dish" }),
		).toHaveValue("P");
	});

	it("moves selection with arrows and Tab without opening the editor", () => {
		renderView();
		const table = tableIn("This week");
		const dish = within(table).getByRole("button", {
			name: "Saturday dish (empty)",
		});
		fireEvent.click(dish);
		fireEvent.keyDown(dish, { key: "ArrowRight" });

		expect(
			within(table).getByRole("button", {
				name: "Saturday grocery list (empty)",
			}),
		).toHaveFocus();
		expect(within(table).queryByRole("textbox")).not.toBeInTheDocument();

		fireEvent.keyDown(
			within(table).getByRole("button", {
				name: "Saturday grocery list (empty)",
			}),
			{ key: "Tab" },
		);
		expect(
			within(table).getByRole("button", { name: "Sunday dish (empty)" }),
		).toHaveFocus();
	});

	it("returns to the selected field on Escape without reverting saved text", () => {
		renderView();
		const table = tableIn("This week");
		const field = within(table).getByRole("button", {
			name: "Saturday dish (empty)",
		});
		fireEvent.click(field);
		fireEvent.keyDown(field, { key: "Enter" });
		fireEvent.change(
			within(table).getByRole("textbox", { name: "Saturday dish" }),
			{ target: { value: "Pasta" } },
		);
		fireEvent.keyDown(
			within(table).getByRole("textbox", { name: "Saturday dish" }),
			{ key: "Escape" },
		);

		expect(
			within(table).queryByRole("textbox", { name: "Saturday dish" }),
		).not.toBeInTheDocument();
		expect(within(table).getByText("Pasta")).toBeInTheDocument();
	});

	it("clears a selected field with Delete and saves", async () => {
		vi.useFakeTimers();
		homeData = {
			...singleGridHome,
			mainGrids: [
				{
					...singleGridHome.mainGrids[0],
					content: {
						...createDefaultMainGridContent(),
						weekdays: {
							...createDefaultMainGridContent().weekdays,
							saturday: { dish: "Pasta", grocery: "" },
						},
					},
				},
			],
		};
		renderView();
		const table = tableIn("This week");
		const field = within(table).getByRole("button", { name: "Saturday dish" });
		fireEvent.click(field);
		fireEvent.keyDown(field, { key: "Delete" });

		expect(
			within(table).getByRole("button", { name: "Saturday dish (empty)" }),
		).toBeInTheDocument();

		await vi.advanceTimersByTimeAsync(WEEK_PLAN_SAVE_DEBOUNCE_MS);
		expect(mockSaveMain).toHaveBeenCalled();
	});

	it("selects custom plan and Previous week fields without opening the editor", () => {
		homeData = stackedGridHome;
		renderView();

		fireEvent.click(
			within(tableIn("Previous week")).getByRole("button", {
				name: "Saturday dish",
			}),
		);
		expect(
			within(tableIn("Previous week")).queryByRole("textbox"),
		).not.toBeInTheDocument();

		fireEvent.click(
			within(tableIn("Custom plans")).getByRole("button", {
				name: "Custom plan name (empty)",
			}),
		);
		expect(
			within(tableIn("Custom plans")).queryByRole("textbox"),
		).not.toBeInTheDocument();
	});

	it("copies and pastes selected field text", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		const readText = vi.fn().mockResolvedValue("Sunday roast\nwith veg");
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: { writeText, readText },
		});
		homeData = {
			...singleGridHome,
			mainGrids: [
				{
					...singleGridHome.mainGrids[0],
					content: {
						...createDefaultMainGridContent(),
						weekdays: {
							...createDefaultMainGridContent().weekdays,
							saturday: { dish: "Pasta", grocery: "" },
						},
					},
				},
			],
		};
		renderView();
		const table = tableIn("This week");
		const saturday = within(table).getByRole("button", {
			name: "Saturday dish",
		});
		fireEvent.click(saturday);
		fireEvent.keyDown(saturday, { key: "c", metaKey: true });
		expect(writeText).toHaveBeenCalledWith("Pasta");

		const sunday = within(table).getByRole("button", {
			name: "Sunday dish (empty)",
		});
		fireEvent.click(sunday);
		fireEvent.keyDown(sunday, { key: "v", metaKey: true });
		expect(
			await within(table).findByRole("button", { name: "Sunday dish" }),
		).toBeInTheDocument();
		expect(within(table).getByText(/Sunday roast/)).toBeInTheDocument();
	});

	it("disables Add to list when a section has no grocery text", () => {
		renderView();
		const thisWeek = screen
			.getByRole("heading", { name: "This week" })
			.closest("section") as HTMLElement;
		expect(
			within(thisWeek).getByRole("button", { name: "Add to list" }),
		).toBeDisabled();
	});

	it("confirms Add to list with source labels and copies checked grocery items", async () => {
		homeData = {
			...singleGridHome,
			mainGrids: [
				{
					...singleGridHome.mainGrids[0],
					content: {
						...createDefaultMainGridContent(),
						weekdays: {
							...createDefaultMainGridContent().weekdays,
							monday: { dish: "Soup", grocery: "eggs" },
							tuesday: { dish: "", grocery: "Eggs" },
						},
					},
				},
			],
		};
		renderView();
		const thisWeek = screen
			.getByRole("heading", { name: "This week" })
			.closest("section") as HTMLElement;
		fireEvent.click(
			within(thisWeek).getByRole("button", { name: "Add to list" }),
		);

		const dialog = screen.getByRole("dialog");
		expect(within(dialog).getByText("eggs x 2")).toBeInTheDocument();
		expect(within(dialog).getByText("Monday, Tuesday")).toBeInTheDocument();
		expect(
			within(dialog).getByRole("checkbox", { name: "eggs x 2" }),
		).toBeChecked();

		fireEvent.click(
			within(dialog).getByRole("button", { name: "Add checked items" }),
		);
		await waitFor(() => {
			expect(mockAddShoppingTexts).toHaveBeenCalledWith({
				householdId: "household-1",
				texts: ["eggs x 2"],
			});
		});
	});

	it("says when Add to list will raise a count already on the list", () => {
		shoppingItems = [{ id: "shop-1", name: "eggs", count: 1, checked: false }];
		homeData = {
			...singleGridHome,
			mainGrids: [
				{
					...singleGridHome.mainGrids[0],
					content: {
						...createDefaultMainGridContent(),
						weekdays: {
							...createDefaultMainGridContent().weekdays,
							monday: { dish: "", grocery: "eggs" },
						},
					},
				},
			],
		};
		renderView();
		const thisWeek = screen
			.getByRole("heading", { name: "This week" })
			.closest("section") as HTMLElement;
		fireEvent.click(
			within(thisWeek).getByRole("button", { name: "Add to list" }),
		);

		expect(
			screen.getByText(
				"Already on the list as eggs. Confirming will make the count 2.",
			),
		).toBeInTheDocument();
	});

	it("starts a bought identical item over instead of raising its count", () => {
		shoppingItems = [{ id: "shop-1", name: "eggs", count: 2, checked: true }];
		homeData = {
			...singleGridHome,
			mainGrids: [
				{
					...singleGridHome.mainGrids[0],
					content: {
						...createDefaultMainGridContent(),
						weekdays: {
							...createDefaultMainGridContent().weekdays,
							monday: { dish: "", grocery: "eggs" },
						},
					},
				},
			],
		};
		renderView();
		const thisWeek = screen
			.getByRole("heading", { name: "This week" })
			.closest("section") as HTMLElement;
		fireEvent.click(
			within(thisWeek).getByRole("button", { name: "Add to list" }),
		);

		expect(
			screen.queryByText(/Already on the list as eggs/),
		).not.toBeInTheDocument();
		expect(screen.getByRole("checkbox", { name: "eggs" })).toBeChecked();
		expect(
			screen.queryByText(/Confirming will make the count/),
		).not.toBeInTheDocument();
	});
});
