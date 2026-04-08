import * as React from "react";
import { cn } from "../../lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-32 w-full rounded-[1.5rem] border border-[color:var(--ui-color-line)] bg-[var(--ui-color-surface-raised)] px-4 py-3 text-sm leading-6 text-[color:var(--ui-color-foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.72)] backdrop-blur-xl transition-all duration-200 placeholder:text-[color:var(--ui-color-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(0,88,188,0.16)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ui-color-background)] disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    );
  },
);

Textarea.displayName = "Textarea";
