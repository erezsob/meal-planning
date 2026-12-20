import { Checkbox } from "@/lib/components/checkbox";
import { cn } from "@/lib/utils";

interface ShoppingCheckProps {
	checked: boolean;
	label: string;
	onCheckedChange: (checked: boolean) => void;
}

/**
 * Large circular check for a shopping-list row.
 * Checking fills the circle and pops the mark in.
 */
export function ShoppingCheck({
	checked,
	label,
	onCheckedChange,
}: ShoppingCheckProps) {
	return (
		<Checkbox
			checked={checked}
			aria-label={label}
			onCheckedChange={(value) => onCheckedChange(value === true)}
			className={cn(
				"size-8 rounded-full border-2 border-primary/50 bg-primary/10 shadow-none",
				"transition-[transform,background-color,border-color,box-shadow] duration-200 ease-out",
				"hover:border-primary hover:bg-primary/20",
				"active:scale-90",
				"data-[state=checked]:border-primary data-[state=checked]:bg-primary",
				"data-[state=checked]:ring-4 data-[state=checked]:ring-primary/25",
				"data-[state=checked]:[&_[data-slot=checkbox-indicator]]:animate-in",
				"data-[state=checked]:[&_[data-slot=checkbox-indicator]]:zoom-in-50",
				"data-[state=checked]:[&_[data-slot=checkbox-indicator]]:duration-200",
				"[&_svg]:size-5",
				"motion-reduce:transition-none motion-reduce:active:scale-100",
				"motion-reduce:data-[state=checked]:[&_[data-slot=checkbox-indicator]]:animate-none",
			)}
		/>
	);
}
