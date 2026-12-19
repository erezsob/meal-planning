import {
	act,
	createEvent,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { LINK_TOOLTIP_DELAY_MS } from "@/lib/constants";
import { PlanTableEditorCell } from "./PlanTable";
import { WeekPlanCellEditor } from "./WeekPlanCellEditor";

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
});

const openEmbeddedEditor = (name: string) => {
	fireEvent.keyDown(screen.getByRole("button", { name }), { key: "Enter" });
};

describe("WeekPlanCellEditor", () => {
	it("renders a focusable cell button in embedded table mode", () => {
		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value="Pasta"
				onChange={vi.fn()}
			/>,
		);

		expect(
			screen.getByRole("button", { name: "Monday dish" }),
		).toBeInTheDocument();
		expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
	});

	it("does not open edit mode when an embedded cell receives focus", () => {
		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value="Pasta"
				onChange={vi.fn()}
			/>,
		);

		fireEvent.focus(screen.getByRole("button", { name: "Monday dish" }));

		expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
	});

	it("opens edit mode when Enter is pressed on an embedded cell", () => {
		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value="Pasta"
				onChange={vi.fn()}
			/>,
		);

		openEmbeddedEditor("Monday dish");

		expect(screen.getByLabelText("Monday dish")).toBeInTheDocument();
	});

	it("replaces embedded cell text when typing starts from display mode", () => {
		const onChange = vi.fn();
		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.keyDown(screen.getByRole("button", { name: "Monday dish" }), {
			key: "R",
		});

		expect(onChange).toHaveBeenCalledWith("R");
		expect(screen.getByLabelText("Monday dish")).toBeInTheDocument();
	});

	it("stretches embedded display button to fill table cell height", () => {
		render(
			<table>
				<tbody>
					<tr>
						<PlanTableEditorCell>
							<WeekPlanCellEditor
								embedded
								label="Monday grocery list"
								value="butter"
								onChange={vi.fn()}
							/>
						</PlanTableEditorCell>
					</tr>
				</tbody>
			</table>,
		);

		expect(
			screen.getByRole("button", { name: "Monday grocery list" }),
		).toHaveClass("absolute", "inset-0");
	});

	it("uses a full-cell overlay for embedded cells with links", () => {
		render(
			<table>
				<tbody>
					<tr>
						<PlanTableEditorCell>
							<WeekPlanCellEditor
								embedded
								label="Monday dish"
								value="Try [Pasta](https://example.com/recipe)"
								onChange={vi.fn()}
							/>
						</PlanTableEditorCell>
					</tr>
				</tbody>
			</table>,
		);

		expect(screen.getByRole("button", { name: "Monday dish" })).toHaveClass(
			"absolute",
			"inset-0",
		);
	});

	it("matches embedded display padding in edit mode", () => {
		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value="Pasta"
				onChange={vi.fn()}
			/>,
		);

		openEmbeddedEditor("Monday dish");

		const textarea = screen.getByLabelText("Monday dish");
		expect(textarea).toHaveClass("px-2");
		expect(textarea).not.toHaveClass("px-3");
	});

	it("places the caret at the end when entering embedded edit mode", async () => {
		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value="Pasta"
				onChange={vi.fn()}
			/>,
		);

		openEmbeddedEditor("Monday dish");

		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;

		await act(async () => {
			await new Promise((resolve) => {
				requestAnimationFrame(resolve);
			});
		});

		expect(textarea.selectionStart).toBe(5);
		expect(textarea.selectionEnd).toBe(5);
	});

	it("keeps the caret position when typing mid-string in embedded multiline edit mode", async () => {
		const StatefulCell = () => {
			const [value, setValue] = useState("line1\nline2\nline3");
			return (
				<WeekPlanCellEditor
					embedded
					label="Monday grocery list"
					value={value}
					onChange={setValue}
				/>
			);
		};

		render(<StatefulCell />);
		openEmbeddedEditor("Monday grocery list");

		const textarea = screen.getByLabelText(
			"Monday grocery list",
		) as HTMLTextAreaElement;

		textarea.setSelectionRange(4, 4);
		fireEvent.change(textarea, {
			target: {
				value: "lineX1\nline2\nline3",
				selectionStart: 5,
				selectionEnd: 5,
			},
		});

		await act(async () => {
			await new Promise((resolve) => {
				requestAnimationFrame(resolve);
			});
		});

		expect(textarea.selectionStart).toBe(5);
		expect(textarea.selectionEnd).toBe(5);
	});

	it("uses the minimum row count for short embedded content in edit mode", () => {
		render(
			<WeekPlanCellEditor
				embedded
				label="Monday grocery list"
				value="noodles"
				onChange={vi.fn()}
			/>,
		);

		openEmbeddedEditor("Monday grocery list");

		expect(
			(screen.getByLabelText("Monday grocery list") as HTMLTextAreaElement)
				.rows,
		).toBe(2);
	});

	it("uses enough rows for multi-line embedded content in edit mode", () => {
		const groceryList = "eggs\nmilk\nbread\nbutter";

		render(
			<WeekPlanCellEditor
				embedded
				label="Monday grocery list"
				value={groceryList}
				onChange={vi.fn()}
			/>,
		);

		openEmbeddedEditor("Monday grocery list");

		expect(
			(screen.getByLabelText("Monday grocery list") as HTMLTextAreaElement)
				.rows,
		).toBeGreaterThanOrEqual(4);
	});

	it("grows embedded edit rows when the user adds lines", () => {
		const StatefulCell = () => {
			const [value, setValue] = useState("eggs");
			return (
				<WeekPlanCellEditor
					embedded
					label="Monday grocery list"
					value={value}
					onChange={setValue}
				/>
			);
		};

		render(<StatefulCell />);

		openEmbeddedEditor("Monday grocery list");
		fireEvent.change(screen.getByLabelText("Monday grocery list"), {
			target: { value: "eggs\nmilk\nbread" },
		});

		expect(
			(screen.getByLabelText("Monday grocery list") as HTMLTextAreaElement)
				.rows,
		).toBeGreaterThanOrEqual(3);
	});

	it("tabs to the next embedded table cell", () => {
		render(
			<table>
				<tbody>
					<tr>
						<td>
							<WeekPlanCellEditor
								embedded
								label="Monday dish"
								value="Pasta"
								onChange={vi.fn()}
							/>
						</td>
						<td>
							<WeekPlanCellEditor
								embedded
								label="Monday grocery list"
								value="noodles"
								onChange={vi.fn()}
							/>
						</td>
					</tr>
				</tbody>
			</table>,
		);

		openEmbeddedEditor("Monday dish");
		const dishInput = screen.getByLabelText("Monday dish");
		fireEvent.keyDown(dishInput, { key: "Tab" });

		expect(
			screen.getByRole("button", { name: "Monday grocery list" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("textbox", { name: "Monday grocery list" }),
		).not.toBeInTheDocument();
	});

	it("enters edit mode when clicking display area", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));

		expect(screen.getByLabelText("Monday dish")).toBeInTheDocument();
	});

	it("enters edit mode when clicking text beside a link", () => {
		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="See https://example.com/recipe"
				onChange={vi.fn()}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "See" }));

		expect(screen.getByLabelText("Monday dish")).toBeInTheDocument();
	});

	it("renders URLs as links without entering edit mode", () => {
		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="See https://example.com/recipe"
				onChange={vi.fn()}
			/>,
		);

		const link = screen.getByRole("link", {
			name: "https://example.com/recipe",
		});
		expect(link).toHaveAttribute("href", "https://example.com/recipe");

		fireEvent.click(link);
		expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
		expect(screen.getByText("See")).toBeInTheDocument();
	});

	it("renders markdown labeled links as the label text", () => {
		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Try [Pasta](https://example.com/recipe)"
				onChange={vi.fn()}
			/>,
		);

		const link = screen.getByRole("link", { name: "Pasta" });
		expect(link).toHaveAttribute("href", "https://example.com/recipe");
		expect(
			screen.queryByText("[Pasta](https://example.com/recipe)"),
		).not.toBeInTheDocument();
	});

	it("renders links in embedded table cells", () => {
		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value="[Pasta](https://example.com/recipe)"
				onChange={vi.fn()}
			/>,
		);

		const link = screen.getByRole("link", { name: "Pasta" });
		expect(link).toHaveAttribute("href", "https://example.com/recipe");

		fireEvent.click(link);
		expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
	});

	it("wraps selected text as a markdown link when pasting a URL", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;
		textarea.setSelectionRange(0, 5);

		fireEvent.paste(textarea, {
			clipboardData: {
				getData: () => "https://example.com/recipe",
			},
		});

		expect(onChange).toHaveBeenCalledWith(
			"[Pasta](https://example.com/recipe)",
		);
	});

	it("pastes plain text over a selection instead of making a link", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;
		textarea.setSelectionRange(0, 5);

		const pasteEvent = createEvent.paste(textarea, {
			clipboardData: {
				getData: () => "not a url",
			},
		});
		fireEvent(textarea, pasteEvent);

		expect(pasteEvent.defaultPrevented).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
	});

	it("pastes normally when nothing is selected", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;
		textarea.setSelectionRange(5, 5);

		const pasteEvent = createEvent.paste(textarea, {
			clipboardData: {
				getData: () => "https://example.com/recipe",
			},
		});
		fireEvent(textarea, pasteEvent);

		expect(pasteEvent.defaultPrevented).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
	});

	it("keeps embedded multi-link text in one inline flow", () => {
		const value = [
			"[this is a test](https://a.example) of the emergency broadcast [system.](https://b.example)",
			"",
			"please listen [carefully.](https://c.example)",
		].join("\n");

		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value={value}
				onChange={vi.fn()}
			/>,
		);

		const carefully = screen.getByRole("link", { name: "carefully." });
		expect(carefully.closest("div")?.textContent).toContain(
			"\n\nplease listen",
		);
		expect(
			screen.getByRole("link", { name: "this is a test" }),
		).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "system." })).toBeInTheDocument();
	});

	it("wraps selected text as a markdown link on Cmd/Ctrl+K", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;
		textarea.setSelectionRange(0, 5);

		fireEvent.keyDown(textarea, { key: "k", metaKey: true });

		fireEvent.change(screen.getByLabelText("Link URL"), {
			target: { value: "https://example.com/recipe" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add link" }));

		expect(onChange).toHaveBeenCalledWith(
			"[Pasta](https://example.com/recipe)",
		);
	});

	it("prepends https:// when Ctrl+K confirms a URL without a scheme", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;
		textarea.setSelectionRange(0, 5);

		fireEvent.keyDown(textarea, { key: "k", metaKey: true });
		fireEvent.change(screen.getByLabelText("Link URL"), {
			target: { value: "example.com/recipe" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add link" }));

		expect(onChange).toHaveBeenCalledWith(
			"[Pasta](https://example.com/recipe)",
		);
	});

	it("does not add a link when Ctrl+K confirms an empty URL", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;
		textarea.setSelectionRange(0, 5);

		fireEvent.keyDown(textarea, { key: "k", metaKey: true });
		fireEvent.click(screen.getByRole("button", { name: "Add link" }));

		expect(onChange).not.toHaveBeenCalled();
	});

	it("saves a link URL from the hover tooltip in an embedded cell", () => {
		vi.useFakeTimers();
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				embedded
				label="Monday dish"
				value="Try [Pasta](https://example.com/recipe) tonight"
				onChange={onChange}
			/>,
		);

		fireEvent.mouseEnter(screen.getByRole("link", { name: "Pasta" }));
		act(() => {
			vi.advanceTimersByTime(LINK_TOOLTIP_DELAY_MS);
		});

		fireEvent.change(screen.getByDisplayValue("https://example.com/recipe"), {
			target: { value: "example.com/new" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save link" }));

		expect(onChange).toHaveBeenCalledWith(
			"Try [Pasta](https://example.com/new) tonight",
		);
	});

	it("edits a link URL from the hover tooltip", () => {
		vi.useFakeTimers();
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Try [Pasta](https://example.com/recipe)"
				onChange={onChange}
			/>,
		);

		fireEvent.mouseEnter(screen.getByRole("link", { name: "Pasta" }));
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

		act(() => {
			vi.advanceTimersByTime(LINK_TOOLTIP_DELAY_MS);
		});

		expect(screen.getByRole("dialog")).toBeInTheDocument();
		expect(
			screen.getByDisplayValue("https://example.com/recipe"),
		).toBeInTheDocument();

		fireEvent.change(screen.getByDisplayValue("https://example.com/recipe"), {
			target: { value: "https://example.com/new" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save link" }));

		expect(onChange).toHaveBeenCalledWith(
			"Try [Pasta](https://example.com/new)",
		);
	});

	it("prepends https:// when the hover tooltip saves a URL without a scheme", () => {
		vi.useFakeTimers();
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Try [Pasta](https://example.com/recipe)"
				onChange={onChange}
			/>,
		);

		fireEvent.mouseEnter(screen.getByRole("link", { name: "Pasta" }));
		act(() => {
			vi.advanceTimersByTime(LINK_TOOLTIP_DELAY_MS);
		});

		fireEvent.change(screen.getByDisplayValue("https://example.com/recipe"), {
			target: { value: "example.com/new" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save link" }));

		expect(onChange).toHaveBeenCalledWith(
			"Try [Pasta](https://example.com/new)",
		);
	});

	it("keeps an http scheme entered in the hover tooltip", () => {
		vi.useFakeTimers();
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Try [Pasta](https://example.com/recipe)"
				onChange={onChange}
			/>,
		);

		fireEvent.mouseEnter(screen.getByRole("link", { name: "Pasta" }));
		act(() => {
			vi.advanceTimersByTime(LINK_TOOLTIP_DELAY_MS);
		});

		fireEvent.change(screen.getByDisplayValue("https://example.com/recipe"), {
			target: { value: "http://example.com/new" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save link" }));

		expect(onChange).toHaveBeenCalledWith(
			"Try [Pasta](http://example.com/new)",
		);
	});

	it("does not replace a link when the hover tooltip URL is empty", () => {
		vi.useFakeTimers();
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Try [Pasta](https://example.com/recipe)"
				onChange={onChange}
			/>,
		);

		fireEvent.mouseEnter(screen.getByRole("link", { name: "Pasta" }));
		act(() => {
			vi.advanceTimersByTime(LINK_TOOLTIP_DELAY_MS);
		});

		fireEvent.change(screen.getByDisplayValue("https://example.com/recipe"), {
			target: { value: "   " },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save link" }));

		expect(onChange).not.toHaveBeenCalled();
	});

	it("unlinks from the hover tooltip while keeping the label", () => {
		vi.useFakeTimers();
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Try [Pasta](https://example.com/recipe)"
				onChange={onChange}
			/>,
		);

		fireEvent.mouseEnter(screen.getByRole("link", { name: "Pasta" }));
		act(() => {
			vi.advanceTimersByTime(LINK_TOOLTIP_DELAY_MS);
		});

		fireEvent.click(screen.getByRole("button", { name: "Unlink" }));

		expect(onChange).toHaveBeenCalledWith("Try Pasta");
	});

	it("continues a hyphen list on Enter", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="- apples"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;
		textarea.setSelectionRange("- apples".length, "- apples".length);

		const event = createEvent.keyDown(textarea, { key: "Enter" });
		fireEvent(textarea, event);

		expect(event.defaultPrevented).toBe(true);
		expect(onChange).toHaveBeenCalledWith("- apples\n- ");
	});

	it("inserts a plain newline when the line is not a list", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		const textarea = screen.getByLabelText(
			"Monday dish",
		) as HTMLTextAreaElement;
		textarea.setSelectionRange("Pasta".length, "Pasta".length);

		const event = createEvent.keyDown(textarea, { key: "Enter" });
		fireEvent(textarea, event);

		expect(event.defaultPrevented).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
	});

	it("calls onChange while editing", () => {
		const onChange = vi.fn();

		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={onChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		fireEvent.change(screen.getByLabelText("Monday dish"), {
			target: { value: "Risotto" },
		});

		expect(onChange).toHaveBeenCalledWith("Risotto");
	});

	it("exits edit mode on blur", () => {
		render(
			<WeekPlanCellEditor
				label="Monday dish"
				value="Pasta"
				onChange={vi.fn()}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Monday dish" }));
		fireEvent.blur(screen.getByLabelText("Monday dish"));

		expect(
			screen.getByRole("button", { name: "Monday dish" }),
		).toBeInTheDocument();
	});
});
