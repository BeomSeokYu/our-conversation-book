import type { ReactNode } from "react";
import { cn, uiClassNames } from "@our-conversation-book/ui";

type StoryCanvasProps = {
  children: ReactNode;
  fullWidth?: boolean;
};

export function StoryCanvas({ children, fullWidth = false }: StoryCanvasProps) {
  return (
    <div
      className={`${uiClassNames.root} ${uiClassNames.gridGround} ${uiClassNames.storyShell}`}
    >
      <div className={fullWidth ? uiClassNames.storyFrameFull : uiClassNames.storyFrame}>
        {children}
      </div>
    </div>
  );
}

type StoryDeckProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

export function StoryDeck({
  eyebrow,
  title,
  description,
  children,
  className,
}: StoryDeckProps) {
  return (
    <section className={cn(uiClassNames.editorialSection, "gap-6", className)}>
      <div className="flex max-w-3xl flex-col gap-3">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-3xl font-bold tracking-[-0.03em] text-[color:var(--ui-color-foreground)]">
          {title}
        </h2>
        {description ? (
          <p className="text-sm leading-7 text-[color:var(--ui-color-muted)]">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

type StoryPanelProps = {
  children: ReactNode;
  className?: string;
};

export function StoryPanel({ children, className }: StoryPanelProps) {
  return (
    <div className={cn(uiClassNames.panel, "p-[var(--ui-spacing-card-y)]", className)}>
      {children}
    </div>
  );
}
