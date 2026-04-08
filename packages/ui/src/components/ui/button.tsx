import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--ui-radius-pill)] text-sm font-semibold tracking-tight no-underline transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(0,88,188,0.18)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ui-color-background)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] text-white visited:text-white hover:-translate-y-0.5 hover:text-white hover:shadow-[0_12px_32px_-6px_rgba(0,18,44,0.22)]",
        secondary:
          "border border-[color:var(--ui-color-line)] bg-[var(--ui-color-surface-raised)] text-[color:var(--ui-color-foreground)] shadow-[0_8px_24px_-4px_rgba(0,18,44,0.06)] backdrop-blur-xl hover:-translate-y-0.5 hover:bg-[rgba(255,255,255,0.92)]",
        outline:
          "border border-[color:var(--ui-color-line)] bg-transparent text-[color:var(--ui-color-foreground)] hover:-translate-y-0.5 hover:bg-[rgba(0,88,188,0.04)]",
        ghost:
          "bg-transparent text-[color:var(--ui-color-foreground)] hover:bg-[rgba(0,88,188,0.06)]",
        link:
          "rounded-none bg-transparent px-0 text-[color:var(--ui-color-primary)] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 py-2.5",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "size-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...(!asChild ? { type } : {})}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";

export { buttonVariants };
