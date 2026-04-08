import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(0,88,188,0.18)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ui-color-background)]",
  {
    variants: {
      variant: {
        default:
          "bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] text-white shadow-[0_8px_24px_-4px_rgba(0,18,44,0.18)]",
        secondary:
          "bg-[var(--ui-color-surface-raised)] text-[color:var(--ui-color-foreground)] shadow-[0_8px_24px_-4px_rgba(0,18,44,0.06)] backdrop-blur-xl",
        success:
          "bg-[rgba(0,105,73,0.12)] text-[color:var(--ui-color-success)] shadow-[0_8px_24px_-4px_rgba(0,18,44,0.04)]",
        outline:
          "border border-[color:var(--ui-color-line)] bg-transparent text-[color:var(--ui-color-foreground)]",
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

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => {
    return (
      <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />
    );
  },
);

Badge.displayName = "Badge";

export { badgeVariants };
