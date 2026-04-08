"use client";

import * as React from "react";
import { cn } from "../../lib/utils";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  indeterminate?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, indeterminate = false, checked, defaultChecked, ...props }, ref) => {
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    React.useEffect(() => {
      if (inputRef.current) {
        inputRef.current.indeterminate = indeterminate;
      }
    }, [indeterminate]);

    const setRef = (node: HTMLInputElement | null) => {
      inputRef.current = node;

      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };

    return (
      <input
        ref={setRef}
        type="checkbox"
        data-state={indeterminate ? "indeterminate" : undefined}
        aria-checked={indeterminate ? "mixed" : checked}
        checked={checked}
        defaultChecked={defaultChecked}
        className={cn(
          "relative size-5 shrink-0 appearance-none rounded-[0.5rem] border border-[color:var(--ui-color-line)] bg-[var(--ui-color-surface-raised)] shadow-[inset_0_1px_0_rgba(255,255,255,0.72)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(0,88,188,0.16)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ui-color-background)] checked:border-[color:var(--ui-color-primary)] checked:bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] checked:shadow-[0_8px_24px_-4px_rgba(0,18,44,0.18)] checked:after:opacity-100 after:absolute after:left-1/2 after:top-[52%] after:h-1.5 after:w-2.5 after:-translate-x-1/2 after:-translate-y-1/2 after:rotate-[-45deg] after:border-l-2 after:border-b-2 after:border-white after:content-[''] after:opacity-0 after:transition-opacity data-[state=indeterminate]:border-[color:var(--ui-color-primary)] data-[state=indeterminate]:bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] data-[state=indeterminate]:shadow-[0_8px_24px_-4px_rgba(0,18,44,0.18)] data-[state=indeterminate]:before:absolute data-[state=indeterminate]:before:left-1/2 data-[state=indeterminate]:before:top-1/2 data-[state=indeterminate]:before:h-0.5 data-[state=indeterminate]:before:w-2.5 data-[state=indeterminate]:before:-translate-x-1/2 data-[state=indeterminate]:before:-translate-y-1/2 data-[state=indeterminate]:before:rounded-full data-[state=indeterminate]:before:bg-white data-[state=indeterminate]:before:content-[''] data-[state=indeterminate]:after:opacity-0 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    );
  },
);

Checkbox.displayName = "Checkbox";
