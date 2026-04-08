import Link from "next/link";
import type { ReactNode } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  cn,
} from "@our-conversation-book/ui";

type DraftRouteFrameProps = {
  children: ReactNode;
  active: "list" | "detail";
};

type DraftIntroMetric = {
  label: string;
  value: ReactNode;
  detail?: string;
};

type DraftPageIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  badgeLabel?: string;
  badgeClassName?: string;
  metrics?: DraftIntroMetric[];
  actions?: ReactNode;
};

type DraftStateCardProps = {
  tone: "loading" | "empty" | "error";
  title: string;
  description: string;
  actions?: ReactNode;
  children?: ReactNode;
};

type DraftFieldSectionProps = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  badge?: ReactNode;
  children: ReactNode;
  className?: string;
};

const toneStyles = {
  loading: {
    badgeLabel: "불러오는 중",
    badgeClassName:
      "border border-transparent bg-[rgba(29,77,71,0.12)] text-[#1d4d47]",
  },
  empty: {
    badgeLabel: "비어 있음",
    badgeClassName:
      "border border-transparent bg-[rgba(95,109,105,0.12)] text-[color:var(--muted)]",
  },
  error: {
    badgeLabel: "문제 발생",
    badgeClassName:
      "border border-transparent bg-[rgba(187,90,60,0.12)] text-[color:var(--accent)]",
  },
} as const;

export function DraftRouteFrame({ children, active }: DraftRouteFrameProps) {
  void active;

  return (
    <>{children}</>
  );
}

export function DraftPageIntro({
  eyebrow,
  title,
  description,
  badgeLabel,
  badgeClassName,
  metrics,
  actions,
}: DraftPageIntroProps) {
  return (
    <Card className="overflow-hidden border border-white/60 bg-[rgba(255,250,242,0.9)]">
      <CardHeader className="gap-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex max-w-3xl flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--accent)]">
                {eyebrow}
              </p>
              {badgeLabel ? (
                <Badge
                  variant="outline"
                  className={cn("border-transparent", badgeClassName)}
                >
                  {badgeLabel}
                </Badge>
              ) : null}
            </div>
            <CardTitle className="text-3xl md:text-[2.25rem]">{title}</CardTitle>
            <CardDescription className="max-w-3xl text-base leading-7 text-[color:var(--muted)]">
              {description}
            </CardDescription>
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center gap-3">{actions}</div>
          ) : null}
        </div>
      </CardHeader>
      {metrics && metrics.length > 0 ? (
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-[1.25rem] border border-[rgba(30,42,40,0.08)] bg-white/70 p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                  {metric.label}
                </p>
                <p className="mt-2 text-lg font-semibold text-[color:var(--foreground)]">
                  {metric.value}
                </p>
                {metric.detail ? (
                  <p className="mt-1 text-sm leading-6 text-[color:var(--muted)]">
                    {metric.detail}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </CardContent>
      ) : null}
    </Card>
  );
}

export function DraftStateCard({
  tone,
  title,
  description,
  actions,
  children,
}: DraftStateCardProps) {
  const style = toneStyles[tone];

  return (
    <Card className="border border-white/60 bg-white">
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="outline" className={cn("border-transparent", style.badgeClassName)}>
            {style.badgeLabel}
          </Badge>
          <p className="text-sm text-[color:var(--muted)]">책 상태 안내</p>
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <CardTitle>{title}</CardTitle>
            <CardDescription className="text-base leading-7 text-[color:var(--muted)]">
              {description}
            </CardDescription>
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center gap-3">{actions}</div>
          ) : null}
        </div>
      </CardHeader>
      {children ? <CardContent>{children}</CardContent> : null}
    </Card>
  );
}

export function DraftFieldSection({
  id,
  eyebrow,
  title,
  description,
  badge,
  children,
  className,
}: DraftFieldSectionProps) {
  return (
    <section aria-labelledby={id} className={className}>
      <Card className="h-full border border-white/60 bg-white">
        <CardHeader className="gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--accent)]">
            {eyebrow}
          </p>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <CardTitle id={id}>{title}</CardTitle>
              {badge}
            </div>
            <CardDescription className="text-sm leading-6 text-[color:var(--muted)]">
              {description}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">{children}</CardContent>
      </Card>
    </section>
  );
}

export function DraftFieldStatusBadge({ edited }: { edited: boolean }) {
  return (
    <Badge variant={edited ? "success" : "secondary"}>
      {edited ? "직접 수정" : "자동 추천"}
    </Badge>
  );
}

export function DraftPageActions({
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: {
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
}) {
  return (
    <>
      <Button asChild variant="secondary">
        <Link href={secondaryHref}>{secondaryLabel}</Link>
      </Button>
      <Button asChild>
        <Link href={primaryHref}>{primaryLabel}</Link>
      </Button>
    </>
  );
}

export function DraftLoadingGrid({ count }: { count: number }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {Array.from({ length: count }).map((_, index) => (
        <Card
          key={`draft-loading-card-${index}`}
          className="overflow-hidden border border-white/60 bg-[rgba(248,250,252,0.92)]"
        >
          <div className="aspect-[4/3] animate-pulse bg-[rgba(187,90,60,0.12)]" />
          <CardContent className="space-y-4 py-6">
            <div className="h-4 w-24 animate-pulse rounded-full bg-[rgba(30,42,40,0.08)]" />
            <div className="h-8 w-3/4 animate-pulse rounded-full bg-[rgba(30,42,40,0.12)]" />
            <div className="space-y-2">
              <div className="h-4 w-full animate-pulse rounded-full bg-[rgba(30,42,40,0.08)]" />
              <div className="h-4 w-5/6 animate-pulse rounded-full bg-[rgba(30,42,40,0.08)]" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function DraftDetailLoadingSections() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {Array.from({ length: 5 }).map((_, index) => (
        <Card
          key={`draft-detail-loading-${index}`}
          className={cn(
            "border border-white/60 bg-[rgba(248,250,252,0.92)]",
            index === 1 || index === 4 ? "lg:col-span-2" : undefined,
          )}
        >
          <CardHeader className="space-y-3">
            <div className="h-4 w-24 animate-pulse rounded-full bg-[rgba(30,42,40,0.08)]" />
            <div className="h-8 w-1/2 animate-pulse rounded-full bg-[rgba(30,42,40,0.12)]" />
            <div className="h-4 w-5/6 animate-pulse rounded-full bg-[rgba(30,42,40,0.08)]" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="h-11 w-full animate-pulse rounded-[1.25rem] bg-[rgba(30,42,40,0.08)]" />
            <div className="h-11 w-4/5 animate-pulse rounded-[1.25rem] bg-[rgba(30,42,40,0.08)]" />
            {index === 2 ? (
              <div className="aspect-[4/3] animate-pulse rounded-[1.25rem] bg-[rgba(187,90,60,0.12)]" />
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
