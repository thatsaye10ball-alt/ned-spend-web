import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

// shadcn-style Badge. Used for discount tags and inventory status;
// stock colours are semantic (green/amber/red) and kept consistent
// everywhere a badge appears.
const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold leading-none",
  {
    variants: {
      variant: {
        default: "bg-brand text-white",
        secondary: "bg-brand-soft text-brand",
        outline: "border border-brand-line bg-white text-brand",
        success: "bg-[#e7f6ec] text-[#1d7a3a]",
        warning: "bg-[#fff4e0] text-[#9a5b00]",
        checking: "border border-[#f5d98a] bg-[#fff8e6] text-[#7a5b12]",
        destructive: "bg-[#fdecea] text-[#b3261e]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
