import { ChevronRight } from "lucide-react";
import { type ReactNode, useState } from "react";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/lib/components/collapsible";
import { SHOPPING_LIST_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface ShoppingBoughtSectionProps {
	count: number;
	children: ReactNode;
}

/**
 * Bought disclosure under the unfinished shopping rows.
 * The control sits on the page without a card, and the bought rows
 * expand and collapse with the same duration as row motion.
 */
export function ShoppingBoughtSection({
	count,
	children,
}: ShoppingBoughtSectionProps) {
	const [open, setOpen] = useState(false);

	return (
		<Collapsible open={open} onOpenChange={setOpen} className="mt-4">
			<CollapsibleTrigger className="flex cursor-pointer items-center gap-1 py-2 text-sm font-medium text-foreground">
				<ChevronRight
					aria-hidden
					className={cn(
						"size-4 transition-transform duration-200 motion-reduce:transition-none",
						open && "rotate-90",
					)}
				/>
				{SHOPPING_LIST_LABELS.bought} ({count})
			</CollapsibleTrigger>
			<CollapsibleContent forceMount>
				<div
					className={cn(
						"grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
						open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
					)}
				>
					<div className="overflow-hidden" inert={!open} aria-hidden={!open}>
						{children}
					</div>
				</div>
			</CollapsibleContent>
		</Collapsible>
	);
}
