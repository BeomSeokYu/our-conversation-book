import * as React from "react";
import { cn } from "../../lib/utils";

export type ProgressStepStatus = "complete" | "current" | "upcoming";

export type ProgressStep = {
  title: string;
  description?: string;
  status?: ProgressStepStatus;
};

export interface ProgressStepsProps
  extends React.OlHTMLAttributes<HTMLOListElement> {
  steps: ProgressStep[];
  currentStep?: number;
}

export function ProgressSteps({
  className,
  steps,
  currentStep = 1,
  ...props
}: ProgressStepsProps) {
  return (
    <ol className={cn("ui-stepper", className)} {...props}>
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const status: ProgressStepStatus =
          step.status ?? (stepNumber < currentStep ? "complete" : stepNumber === currentStep ? "current" : "upcoming");

        const indicatorClassName =
          status === "complete"
            ? "bg-[rgba(0,105,73,0.12)] text-[color:var(--ui-color-success)]"
            : status === "current"
              ? "bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] text-white shadow-[0_8px_24px_-4px_rgba(0,18,44,0.18)]"
              : "bg-[var(--ui-color-surface-muted)] text-[color:var(--ui-color-muted)]";

        return (
          <li
            key={`${step.title}-${stepNumber}`}
            className="grid grid-cols-[auto,1fr] gap-4 rounded-[1.5rem] bg-[var(--ui-color-surface-raised)] p-4 shadow-[0_8px_24px_-4px_rgba(0,18,44,0.06)] backdrop-blur-xl"
          >
            <div
              className={cn(
                "flex size-10 items-center justify-center rounded-full text-sm font-semibold",
                indicatorClassName,
              )}
              aria-hidden="true"
            >
              {stepNumber}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-sm font-semibold tracking-[-0.02em] text-[color:var(--ui-color-foreground)]">
                {step.title}
              </p>
              {step.description ? (
                <p className="text-sm leading-6 text-[color:var(--ui-color-muted)]">
                  {step.description}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
