import {
	type ChangeEvent,
	type ClipboardEvent,
	type KeyboardEvent,
	type MouseEvent,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { Textarea } from "@/lib/components/textarea";
import { LINK_TOOLTIP_DELAY_MS, WEEK_PLAN_FIELD_ATTR } from "@/lib/constants";
import {
	isHttpUrl,
	parseLinkifiedSegments,
	type TextSegment,
	wrapSelectionAsMarkdownLink,
} from "@/lib/linkify";
import { cn } from "@/lib/utils";
import {
	applyWeekPlanListKey,
	type WeekPlanListEdit,
} from "@/lib/weekPlanList";
import { planTableTypedKey } from "./planTableSelection";
import { WeekPlanLinkDialog } from "./WeekPlanLinkDialog";
import { WeekPlanLinkTooltip } from "./WeekPlanLinkTooltip";

const WEEK_PLAN_CELL_SELECTOR = "[data-week-plan-cell]";

/** Replace the selection with the browser's own edit command so Cmd+Z can undo it. */
const writeUndoableListEdit = (
	textarea: HTMLTextAreaElement,
	edit: WeekPlanListEdit,
): string => {
	textarea.setSelectionRange(edit.replaceStart, edit.replaceEnd);
	if (typeof document.execCommand !== "function") return edit.text;
	const wrote =
		edit.insert === ""
			? document.execCommand("delete")
			: document.execCommand("insertText", false, edit.insert);
	return wrote && textarea.value === edit.text ? textarea.value : edit.text;
};

/** Minimum textarea rows when entering edit mode, based on existing content. */
const computeEditRowCount = (value: string, minRows: number): number =>
	Math.max(minRows, value.split("\n").length || 1);

type LinkSegment = Extract<TextSegment, { type: "link" }>;

interface WeekPlanCellEditorProps {
	/** Accessible label for the field */
	label: string;
	value: string;
	onChange: (value: string) => void;
	className?: string;
	minRows?: number;
	/** Flush styling for use inside a bordered table */
	embedded?: boolean;
	/** Stable id for desktop table selection */
	fieldId?: string;
	/** Called when an embedded field is focused or clicked */
	onSelect?: () => void;
}

const displayClassName = (hasValue: boolean, className?: string) =>
	cn(
		"w-full min-w-0 rounded-md border border-transparent text-left text-sm whitespace-pre-wrap break-words",
		"min-h-[3rem] px-3 py-2",
		"hover:border-border hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
		!hasValue && "text-muted-foreground",
		className,
	);

const textareaClassName = (embedded: boolean, className?: string) =>
	cn(
		"bg-background text-left",
		embedded
			? "absolute inset-0 block min-h-0 resize-none align-top px-2 py-2 text-sm"
			: "min-h-[3rem] resize-y",
		embedded &&
			"max-w-full min-w-0 rounded-none border-0 shadow-none focus-visible:ring-0",
		className,
	);

const startEditingOnKeyDown = (
	event: KeyboardEvent,
	startEditing: () => void,
) => {
	if (event.key === "Enter" || event.key === " ") {
		event.preventDefault();
		startEditing();
	}
};

const startEmbeddedEditingOnKeyDown = ({
	event,
	startEditing,
	onChange,
}: {
	event: KeyboardEvent;
	startEditing: () => void;
	onChange: (value: string) => void;
}) => {
	if (event.key === "Enter" || event.key === "F2") {
		event.preventDefault();
		startEditing();
		return;
	}

	const typed = planTableTypedKey({
		key: event.key,
		metaKey: event.metaKey,
		ctrlKey: event.ctrlKey,
		altKey: event.altKey,
		isComposing: event.nativeEvent.isComposing,
	});
	if (!typed) return;

	event.preventDefault();
	onChange(typed);
	startEditing();
};

const focusNextTableCell = ({
	event,
	onClose,
}: {
	event: KeyboardEvent<HTMLTextAreaElement>;
	onClose: () => void;
}) => {
	const table = event.currentTarget.closest("table");
	if (!table) return;

	const cells = [
		...table.querySelectorAll<HTMLElement>(WEEK_PLAN_CELL_SELECTOR),
	];
	const current = event.currentTarget.closest<HTMLElement>(
		WEEK_PLAN_CELL_SELECTOR,
	);
	if (!current) return;

	const index = cells.indexOf(current);
	const next = cells[index + (event.shiftKey ? -1 : 1)];
	if (!next) return;

	event.preventDefault();
	onClose();
	next.focus();
};

const applyLinkWrap = ({
	text,
	selectionStart,
	selectionEnd,
	url,
	onChange,
	textarea,
}: {
	text: string;
	selectionStart: number;
	selectionEnd: number;
	url: string;
	onChange: (value: string) => void;
	textarea: HTMLTextAreaElement | null;
}) => {
	const result = wrapSelectionAsMarkdownLink({
		text,
		selectionStart,
		selectionEnd,
		url,
	});
	if (!result) return false;

	onChange(result.text);
	if (textarea) {
		requestAnimationFrame(() => {
			textarea.setSelectionRange(result.cursor, result.cursor);
		});
	}
	return true;
};

/**
 * Editable week plan cell — display mode with linkified URLs, edit mode with textarea.
 */
export function WeekPlanCellEditor({
	label,
	value,
	onChange,
	className,
	minRows = 2,
	embedded = false,
	fieldId,
	onSelect,
}: WeekPlanCellEditorProps) {
	const [isEditing, setIsEditing] = useState(false);
	const [activeLinkStart, setActiveLinkStart] = useState<number | null>(null);
	const [linkSelection, setLinkSelection] = useState<{
		start: number;
		end: number;
	} | null>(null);
	const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const focusCaretAtEndOnMountRef = useRef(false);
	const pendingSelectionRef = useRef<{ start: number; end: number } | null>(
		null,
	);
	const displayButtonRef = useRef<HTMLButtonElement | null>(null);
	const fieldAttr = fieldId ? { [WEEK_PLAN_FIELD_ATTR]: fieldId } : {};

	const startEditing = () => {
		setActiveLinkStart(null);
		focusCaretAtEndOnMountRef.current = true;
		setIsEditing(true);
	};

	const setTextareaRef = useCallback((node: HTMLTextAreaElement | null) => {
		textareaRef.current = node;
		if (node && focusCaretAtEndOnMountRef.current) {
			focusCaretAtEndOnMountRef.current = false;
			const length = node.value.length;
			node.setSelectionRange(length, length);
		}
	}, []);

	// Restore caret after the controlled value updates from parent state.
	// Run after each committed value sync. Refs are read inside the effect.
	useLayoutEffect(() => {
		if (!isEditing) return;
		const textarea = textareaRef.current;
		const pending = pendingSelectionRef.current;
		if (!textarea || !pending) return;
		pendingSelectionRef.current = null;
		textarea.setSelectionRange(pending.start, pending.end);
	}, [isEditing, value]);

	const handleTextareaChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
		pendingSelectionRef.current = {
			start: event.target.selectionStart,
			end: event.target.selectionEnd,
		};
		onChange(event.target.value);
	};
	const stopEditing = (restoreFocus = false) => {
		setLinkSelection(null);
		setIsEditing(false);
		if (embedded && restoreFocus) {
			requestAnimationFrame(() => {
				displayButtonRef.current?.focus();
			});
		}
	};

	useEffect(() => {
		return () => {
			if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
		};
	}, []);

	const clearHoverTimer = () => {
		if (hoverTimerRef.current) {
			clearTimeout(hoverTimerRef.current);
			hoverTimerRef.current = null;
		}
	};

	const scheduleTooltip = (segment: LinkSegment) => {
		clearHoverTimer();
		hoverTimerRef.current = setTimeout(() => {
			setActiveLinkStart(segment.start);
		}, LINK_TOOLTIP_DELAY_MS);
	};

	const hideTooltipSoon = () => {
		clearHoverTimer();
		hoverTimerRef.current = setTimeout(() => {
			setActiveLinkStart(null);
		}, LINK_TOOLTIP_DELAY_MS);
	};

	const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
		const pasted = event.clipboardData.getData("text");
		if (!isHttpUrl(pasted)) return;
		const applied = applyLinkWrap({
			text: value,
			selectionStart: event.currentTarget.selectionStart,
			selectionEnd: event.currentTarget.selectionEnd,
			url: pasted,
			onChange,
			textarea: event.currentTarget,
		});
		if (applied) event.preventDefault();
	};

	const handleTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
			event.preventDefault();
			const { selectionStart, selectionEnd } = event.currentTarget;
			if (selectionStart === selectionEnd) return;
			setLinkSelection({ start: selectionStart, end: selectionEnd });
			return;
		}

		if (
			(event.key === "Enter" || event.key === "Backspace") &&
			!event.nativeEvent.isComposing
		) {
			const edit = applyWeekPlanListKey({
				text: value,
				selectionStart: event.currentTarget.selectionStart,
				selectionEnd: event.currentTarget.selectionEnd,
				key: event.key,
			});
			if (edit) {
				event.preventDefault();
				const next = writeUndoableListEdit(event.currentTarget, edit);
				pendingSelectionRef.current = { start: edit.cursor, end: edit.cursor };
				onChange(next);
				return;
			}
		}

		if (event.key === "Escape" && !linkSelection) {
			event.preventDefault();
			stopEditing(true);
			return;
		}

		if (event.key === "Tab" && embedded && !linkSelection) {
			focusNextTableCell({
				event,
				onClose: () => stopEditing(false),
			});
		}
	};

	const handleLinkDialogSubmit = (url: string) => {
		if (!linkSelection) return;
		applyLinkWrap({
			text: value,
			selectionStart: linkSelection.start,
			selectionEnd: linkSelection.end,
			url,
			onChange,
			textarea: textareaRef.current,
		});
		setLinkSelection(null);
	};

	if (isEditing) {
		const editor = (
			<>
				<Textarea
					ref={setTextareaRef}
					data-week-plan-cell
					{...fieldAttr}
					aria-label={label}
					value={value}
					onChange={handleTextareaChange}
					onBlur={() => {
						if (linkSelection) return;
						stopEditing();
					}}
					onPaste={handlePaste}
					onKeyDown={handleTextareaKeyDown}
					autoFocus
					rows={embedded ? computeEditRowCount(value, minRows) : minRows}
					className={textareaClassName(embedded, className)}
				/>
				{linkSelection && (
					<WeekPlanLinkDialog
						onSubmit={handleLinkDialogSubmit}
						onCancel={() => setLinkSelection(null)}
					/>
				)}
			</>
		);

		if (embedded) {
			return (
				<>
					<div
						aria-hidden="true"
						className="invisible px-2 py-2 text-sm whitespace-pre-wrap break-words"
					>
						{value || " "}
					</div>
					{editor}
				</>
			);
		}

		return <div className="relative">{editor}</div>;
	}

	const segments = parseLinkifiedSegments(value);
	const ariaLabel = `${label}${value ? "" : " (empty)"}`;
	const hasLinks = segments.some((segment) => segment.type === "link");

	const displayText =
		segments.length === 0 ? (
			<span className="text-muted-foreground"> </span>
		) : (
			segments.map((segment, index) => (
				<span key={`text-${segment.value}-${index}`}>{segment.value}</span>
			))
		);

	if (!hasLinks) {
		if (embedded) {
			return (
				<>
					<div
						className={cn(
							"px-2 py-2 text-left text-sm whitespace-pre-wrap break-words pointer-events-none",
							!value && "text-muted-foreground",
							className,
						)}
					>
						{displayText}
					</div>
					<button
						ref={displayButtonRef}
						type="button"
						data-week-plan-cell
						{...fieldAttr}
						aria-label={ariaLabel}
						onClick={() => onSelect?.()}
						onDoubleClick={startEditing}
						onFocus={() => onSelect?.()}
						onKeyDown={(event) =>
							startEmbeddedEditingOnKeyDown({
								event,
								startEditing,
								onChange,
							})
						}
						className="absolute inset-0 z-10 border-0 bg-transparent px-2 py-2 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-0"
					/>
				</>
			);
		}

		return (
			<button
				type="button"
				data-week-plan-cell
				aria-label={ariaLabel}
				onClick={startEditing}
				className={displayClassName(Boolean(value), className)}
			>
				{displayText}
			</button>
		);
	}

	const handleTextClick = (event: MouseEvent<HTMLSpanElement>) => {
		event.stopPropagation();
		if (embedded) {
			onSelect?.();
			return;
		}
		startEditing();
	};

	const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
		event.stopPropagation();
	};

	const linkSegments = segments.map((segment, index) =>
		segment.type === "link" ? (
			<span
				key={`link-${segment.start}-${segment.raw}-${index}`}
				className="relative inline"
			>
				<a
					href={segment.href}
					target="_blank"
					rel="noopener noreferrer"
					className="text-primary underline underline-offset-2"
					onClick={handleLinkClick}
					onMouseEnter={() => scheduleTooltip(segment)}
					onMouseLeave={hideTooltipSoon}
				>
					{segment.value}
				</a>
				{activeLinkStart === segment.start && (
					<WeekPlanLinkTooltip
						segment={segment}
						cellValue={value}
						onChange={onChange}
						onClose={() => setActiveLinkStart(null)}
						onKeepOpen={clearHoverTimer}
						onRequestClose={hideTooltipSoon}
					/>
				)}
			</span>
		) : (
			// A button's used display is inline-block, which traps newlines inside the segment.
			<span
				key={`text-${segment.value}-${index}`}
				role="button"
				tabIndex={0}
				className="pointer-events-auto whitespace-pre-wrap wrap-break-word"
				onClick={handleTextClick}
				onDoubleClick={embedded ? startEditing : undefined}
				onKeyDown={(event) =>
					embedded
						? startEmbeddedEditingOnKeyDown({
								event,
								startEditing,
								onChange,
							})
						: startEditingOnKeyDown(event, startEditing)
				}
			>
				{segment.value}
			</span>
		),
	);

	if (embedded) {
		return (
			<>
				<button
					ref={displayButtonRef}
					type="button"
					data-week-plan-cell
					{...fieldAttr}
					className="absolute inset-0 z-0 border-0 bg-transparent px-2 py-2 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-0"
					aria-label={ariaLabel}
					onClick={() => onSelect?.()}
					onDoubleClick={startEditing}
					onFocus={() => onSelect?.()}
					onKeyDown={(event) =>
						startEmbeddedEditingOnKeyDown({
							event,
							startEditing,
							onChange,
						})
					}
				/>
				<div className="relative z-10 px-2 py-2 text-left text-sm whitespace-pre-wrap wrap-break-word pointer-events-none [&_a]:pointer-events-auto">
					{linkSegments}
				</div>
			</>
		);
	}

	return (
		<div
			className={cn(displayClassName(Boolean(value), className), "relative")}
		>
			{linkSegments}
			<button
				type="button"
				data-week-plan-cell
				className="sr-only"
				onClick={startEditing}
			>
				Edit {label}
			</button>
		</div>
	);
}
