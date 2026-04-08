import * as React from "react";
import Link from "next/link";
import {
  BookOpenText,
  FileText,
  Info,
  MapPinned,
  PackageCheck,
  ReceiptText,
  Truck,
} from "lucide-react";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Input } from "../ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Textarea } from "../ui/textarea";
import { cn } from "../../lib/utils";

type ActionVariant = React.ComponentProps<typeof Button>["variant"];

type ActionProps = {
  label: string;
  href?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  variant?: ActionVariant;
  className?: string;
};

type SummaryItem = {
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
};

type EpisodePreviewItem = {
  title: string;
  detail: string;
  tone?: "default" | "muted";
};

export type CheckoutShippingForm = {
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address1: string;
  address2: string;
  memo: string;
};

type CheckoutAmountItem = {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "positive" | "muted";
};

type CheckoutBanner = {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  tone?: "default" | "success" | "warning";
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
};

export type BookSourceSummaryPanelProps = {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  bookTitle: string;
  bookSubtitle?: React.ReactNode;
  items: SummaryItem[];
  episodes?: EpisodePreviewItem[];
  note?: React.ReactNode;
  className?: string;
};

export type CheckoutReviewPanelProps = {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  bookBadge?: string;
  bookTitle: string;
  bookSubtitle?: React.ReactNode;
  bookDetails: SummaryItem[];
  editAction?: ActionProps;
  shipping: CheckoutShippingForm;
  onShippingChange?: (
    field: keyof CheckoutShippingForm,
    value: string,
  ) => void;
  shippingDisabled?: boolean;
  amountItems: CheckoutAmountItem[];
  totalAmount: React.ReactNode;
  agreementLabel?: React.ReactNode;
  agreed?: boolean;
  onAgreementChange?: (checked: boolean) => void;
  estimateAction?: ActionProps;
  orderAction?: ActionProps;
  actionNotice?: React.ReactNode;
  banner?: CheckoutBanner;
  note?: React.ReactNode;
  className?: string;
};

export type MemberOrderHistoryPanelProps = {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  supportNote?: React.ReactNode;
  showLookupCodeColumn?: boolean;
  countLabel?: React.ReactNode;
  showFooterNote?: boolean;
  orders: Array<{
    orderUid: string;
    orderNumber: string;
    title: string;
    placedAt: string;
    status: string;
    rawStatusDisplay?: string | null;
    rawStatusCode?: number | null;
    nextStep?: string;
    canCancel?: boolean;
    canPatchShipping?: boolean;
    trackingNumber?: string | null;
    actions?: ActionProps[];
  }>;
  emptyMessage?: React.ReactNode;
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  className?: string;
};

function ActionButton({
  label,
  href,
  onClick,
  disabled,
  variant = "default",
  className,
}: ActionProps) {
  if (href) {
    return (
      <Button asChild variant={variant} className={className}>
        <Link href={href}>{label}</Link>
      </Button>
    );
  }

  return (
    <Button
      variant={variant}
      className={className}
      onClick={onClick}
      disabled={disabled}
      type="button"
    >
      {label}
    </Button>
  );
}

function StatusPill({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "success" | "warning" | "muted";
}) {
  const toneClassName =
    tone === "success"
      ? "bg-[rgba(22,163,74,0.12)] text-[#15803d]"
      : tone === "warning"
        ? "bg-[rgba(217,119,6,0.12)] text-[#b45309]"
        : tone === "muted"
          ? "bg-[rgba(148,163,184,0.14)] text-[color:var(--ui-color-muted)]"
          : "bg-[rgba(0,88,188,0.1)] text-[color:var(--ui-color-primary)]";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-[0.14em] uppercase",
        toneClassName,
      )}
    >
      {children}
    </span>
  );
}

function formatOrderStatusLabel(input: {
  status: string;
  rawStatusDisplay?: string | null;
}) {
  if (input.rawStatusDisplay) {
    return input.rawStatusDisplay;
  }

  switch (input.status) {
    case "confirmed":
      return "제작 확정";
    case "in_production":
      return "제작 중";
    case "production_complete":
      return "제작 완료";
    case "shipped":
      return "배송 중";
    case "delivered":
      return "배송 완료";
    case "cancelled":
      return "취소됨";
    case "error":
      return "오류";
    case "processing":
    default:
      return "진행 중";
  }
}

function Panel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-[2rem] border border-white/70 bg-white/88 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.18)] backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </section>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2" htmlFor={htmlFor}>
      <span className="text-sm font-semibold text-[color:var(--ui-color-muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function formatOrderDate(value: string) {
  return new Date(value).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function BookSourceSummaryPanel({
  eyebrow = "Book blueprint",
  title,
  description,
  bookTitle,
  bookSubtitle,
  items,
  episodes,
  note,
  className,
}: BookSourceSummaryPanelProps) {
  return (
    <Panel className={cn("mx-auto w-full max-w-5xl p-5 md:p-8", className)}>
      <div className="grid gap-6 md:gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-[rgba(0,88,188,0.08)] text-[color:var(--ui-color-primary)]">
                <BookOpenText className="size-5" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--ui-color-primary)]">
                {eyebrow}
              </p>
            </div>
            <div className="rounded-[1.75rem] bg-[linear-gradient(145deg,rgba(244,249,255,0.96),rgba(255,255,255,0.92))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] md:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--ui-color-muted)]">
                {title}
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-[color:var(--ui-color-foreground)]">
                {bookTitle}
              </h2>
              {bookSubtitle ? (
                <p className="mt-2 text-sm leading-7 text-[color:var(--ui-color-muted)]">
                  {bookSubtitle}
                </p>
              ) : null}
              {description ? (
                <p className="mt-4 text-sm leading-7 text-[color:var(--ui-color-muted)]">
                  {description}
                </p>
              ) : null}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
              <div
                key={item.label}
                className="rounded-[1.35rem] border border-[rgba(226,232,240,0.9)] bg-[rgba(248,250,252,0.85)] p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--ui-color-muted)]">
                  {item.label}
                </p>
                <p className="mt-2 text-sm font-semibold leading-6 text-[color:var(--ui-color-foreground)]">
                  {item.value}
                </p>
                {item.detail ? (
                  <p className="mt-1 text-xs leading-5 text-[color:var(--ui-color-muted)]">
                    {item.detail}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          {note ? (
            <div className="rounded-[1.35rem] border border-[rgba(0,88,188,0.12)] bg-[rgba(0,88,188,0.04)] px-5 py-4 text-sm leading-7 text-[color:var(--ui-color-foreground)]">
              {note}
            </div>
          ) : null}
        </div>
        <div className="space-y-4">
          <div className="rounded-[1.75rem] bg-[linear-gradient(160deg,rgba(10,37,64,0.96),rgba(31,97,141,0.88))] p-5 text-white shadow-[0_24px_80px_-36px_rgba(14,30,62,0.52)] md:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/72">
              SweetBook-ready
            </p>
            <p className="mt-4 text-2xl font-bold tracking-[-0.03em]">
              카카오톡 내보내기 파일에서 책 정보를 바로 만듭니다.
            </p>
            <p className="mt-3 text-sm leading-7 text-white/78">
              제목, 대화 기간, 에피소드, 페이지 계획을 먼저 정리해 두면 이후
              표지, 내지, 주문 전 확인 화면까지 같은 정보를 이어서 사용합니다.
            </p>
          </div>
          <div className="rounded-[1.75rem] border border-[rgba(226,232,240,0.92)] bg-[rgba(248,250,252,0.94)] p-5 md:p-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-white text-[color:var(--ui-color-primary)] shadow-sm">
                <FileText className="size-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[color:var(--ui-color-foreground)]">
                  에피소드 미리보기
                </p>
                <p className="text-xs leading-5 text-[color:var(--ui-color-muted)]">
                  첫 책 구성에 바로 사용할 항목입니다.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-3">
              {(episodes && episodes.length > 0
                ? episodes
                : [
                  {
                    title: "업로드 후 대표 에피소드가 여기에 표시됩니다.",
                    detail: "대화 날짜와 예상 페이지 수를 함께 보여줍니다.",
                    tone: "muted" as const,
                  },
                ]
              ).map((episode) => (
                <div
                  key={`${episode.title}-${episode.detail}`}
                  className="rounded-[1.2rem] border border-white bg-white/92 px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold leading-6 text-[color:var(--ui-color-foreground)]">
                      {episode.title}
                    </p>
                    <StatusPill tone={episode.tone === "muted" ? "muted" : "default"}>
                      준비
                    </StatusPill>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[color:var(--ui-color-muted)]">
                    {episode.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

export function CheckoutReviewPanel({
  eyebrow = "Order review",
  title,
  description,
  bookBadge,
  bookTitle,
  bookSubtitle,
  bookDetails,
  editAction,
  shipping,
  onShippingChange,
  shippingDisabled = false,
  amountItems,
  totalAmount,
  agreementLabel,
  agreed = false,
  onAgreementChange,
  estimateAction,
  orderAction,
  actionNotice,
  banner,
  note,
  className,
}: CheckoutReviewPanelProps) {
  const bannerTone =
    banner?.tone === "success"
      ? "border-[rgba(22,163,74,0.18)] bg-[linear-gradient(135deg,rgba(22,163,74,0.12),rgrgba(22,163,74,0.12))]"
      : banner?.tone === "warning"
        ? "border-[rgba(217,119,6,0.18)] bg-[linear-gradient(135deg,rgba(217,119,6,0.1),rgba(217,119,6,0.1))]"
        : "border-[rgba(0,88,188,0.16)] bg-[linear-gradient(135deg,rgba(0,88,188,0.08),rgba(0,88,188,0.08))]";

  const bannerIcon =
    banner?.tone === "success" ? (
      <PackageCheck className="size-5" />
    ) : (
      <Info className="size-5" />
    );

  const bannerIconTone =
    banner?.tone === "success"
      ? "bg-[rgba(22,163,74,0.12)] text-[#15803d]"
      : banner?.tone === "warning"
        ? "bg-[rgba(217,119,6,0.12)] text-[#b45309]"
        : "bg-[rgba(0,88,188,0.1)] text-[color:var(--ui-color-primary)]";

  return (
    <div className={cn("mx-auto flex w-full max-w-6xl flex-col gap-6", className)}>
      {banner ? (
        <div className={cn("rounded-[1.75rem] border p-5 md:p-6", bannerTone)}>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-4">
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.48)]",
                    bannerIconTone,
                  )}
                >
                  {bannerIcon}
                </div>
                <div className="min-w-0 space-y-2">
                  {banner.eyebrow ? (
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--ui-color-primary)]">
                      {banner.eyebrow}
                    </p>
                  ) : null}
                  <p className="text-xl font-semibold tracking-[-0.02em] text-[color:var(--ui-color-foreground)]">
                    {banner.title}
                  </p>
                </div>
              </div>
              {banner.description ? (
                <div className="text-sm leading-6 text-[color:var(--ui-color-muted)]">
                  {banner.description}
                </div>
              ) : null}
            </div>
            {(banner.primaryAction || banner.secondaryAction) ? (
              <div className="flex flex-col gap-3 sm:flex-row lg:min-w-[14rem] lg:flex-col">
                {banner.primaryAction ? (
                  <ActionButton
                    {...banner.primaryAction}
                    className={cn(
                      "w-full justify-center",
                      banner.primaryAction.className,
                    )}
                  />
                ) : null}
                {banner.secondaryAction ? (
                  <ActionButton
                    {...banner.secondaryAction}
                    variant={banner.secondaryAction.variant ?? "secondary"}
                    className={cn(
                      "w-full justify-center",
                      banner.secondaryAction.className,
                    )}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
          {eyebrow}
        </p>
        <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[color:var(--ui-color-foreground)] md:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-3xl text-sm leading-7 text-[color:var(--ui-color-muted)]">
            {description}
          </p>
        ) : null}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_0.95fr]">
        <div className="flex flex-col gap-6">
          <Panel className="p-5 md:p-8">
            <div className="grid gap-6 md:grid-cols-[200px_1fr]">
              <div className="relative overflow-hidden rounded-[1.6rem] bg-[linear-gradient(165deg,rgba(227,242,253,0.96),rgba(255,255,255,0.9))] px-5 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.72)] md:px-6 md:py-8">
                <div className="absolute inset-x-0 top-0 h-20 bg-[linear-gradient(180deg,rgba(255,255,255,0.72),transparent)]" />
                <div className="relative flex h-full min-h-[220px] flex-col justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-[color:var(--ui-color-muted)]">
                    Book
                  </p>
                  <div className="space-y-2">
                    <p className="text-xl font-extrabold tracking-[-0.03em] text-[color:var(--ui-color-foreground)]">
                      {bookTitle}
                    </p>
                    {bookSubtitle ? (
                      <p className="text-xs leading-6 text-[color:var(--ui-color-muted)]">
                        {bookSubtitle}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-3">
                    {bookBadge ? <StatusPill>{bookBadge}</StatusPill> : null}
                    <h2 className="text-3xl font-bold tracking-[-0.03em] text-[color:var(--ui-color-foreground)]">
                      {bookTitle}
                    </h2>
                  </div>
                  {editAction ? (
                    <ActionButton
                      {...editAction}
                      variant={editAction.variant ?? "ghost"}
                      className={cn(
                        "gap-2 rounded-full px-4 py-2 text-sm font-semibold text-[color:var(--ui-color-primary)]",
                        editAction.className,
                      )}
                    />
                  ) : null}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {bookDetails.map((item) => (
                    <div key={item.label}>
                      <p className="text-sm text-[color:var(--ui-color-muted)]">
                        {item.label}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[color:var(--ui-color-foreground)]">
                        {item.value}
                      </p>
                      {item.detail ? (
                        <p className="mt-1 text-xs leading-5 text-[color:var(--ui-color-muted)]">
                          {item.detail}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Panel>

          <Panel className="p-5 md:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-[rgba(0,88,188,0.08)] text-[color:var(--ui-color-primary)]">
                <MapPinned className="size-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[color:var(--ui-color-foreground)]">
                  배송지 정보
                </h3>
                <p className="text-sm text-[color:var(--ui-color-muted)]">
                  예상 금액 확인과 주문 요청에 같은 배송 정보를 사용합니다.
                </p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="받는 사람" htmlFor="checkout-recipient-name">
                <Input
                  id="checkout-recipient-name"
                  value={shipping.recipientName}
                  disabled={shippingDisabled}
                  onChange={(event) =>
                    onShippingChange?.("recipientName", event.target.value)
                  }
                />
              </Field>
              <Field label="연락처" htmlFor="checkout-recipient-phone">
                <Input
                  id="checkout-recipient-phone"
                  value={shipping.recipientPhone}
                  disabled={shippingDisabled}
                  onChange={(event) =>
                    onShippingChange?.("recipientPhone", event.target.value)
                  }
                />
              </Field>
            </div>
            <div className="mt-4 grid gap-4">
              <Field label="우편번호" htmlFor="checkout-postal-code">
                <Input
                  id="checkout-postal-code"
                  value={shipping.postalCode}
                  disabled={shippingDisabled}
                  onChange={(event) =>
                    onShippingChange?.("postalCode", event.target.value)
                  }
                />
              </Field>
              <Field label="기본 주소" htmlFor="checkout-address1">
                <Input
                  id="checkout-address1"
                  value={shipping.address1}
                  disabled={shippingDisabled}
                  onChange={(event) =>
                    onShippingChange?.("address1", event.target.value)
                  }
                />
              </Field>
              <Field label="상세 주소" htmlFor="checkout-address2">
                <Input
                  id="checkout-address2"
                  value={shipping.address2}
                  disabled={shippingDisabled}
                  onChange={(event) =>
                    onShippingChange?.("address2", event.target.value)
                  }
                />
              </Field>
              <Field label="배송 메모" htmlFor="checkout-memo">
                <Textarea
                  id="checkout-memo"
                  className="min-h-24"
                  value={shipping.memo}
                  disabled={shippingDisabled}
                  onChange={(event) =>
                    onShippingChange?.("memo", event.target.value)
                  }
                />
              </Field>
            </div>
          </Panel>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-28">
          <Panel className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-[rgba(0,88,188,0.08)] text-[color:var(--ui-color-primary)]">
                <ReceiptText className="size-5" />
              </div>
              <h3 className="text-lg font-bold text-[color:var(--ui-color-foreground)]">
                최종 주문 예상 금액
              </h3>
            </div>
            <div className="mt-6 flex flex-col gap-4">
              {amountItems.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-[color:var(--ui-color-muted)]">
                    {item.label}
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      item.tone === "positive"
                        ? "text-[#15803d]"
                        : item.tone === "muted"
                          ? "text-[color:var(--ui-color-muted)]"
                          : "text-[color:var(--ui-color-foreground)]",
                    )}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
              <div className="flex items-end justify-between border-t border-[rgba(226,232,240,0.9)] pt-5">
                <span className="font-bold text-[color:var(--ui-color-foreground)]">
                  총 주문 예상 금액
                </span>
                <span className="text-4xl font-extrabold tracking-[-0.04em] text-[color:var(--ui-color-primary)]">
                  {totalAmount}
                </span>
              </div>
            </div>
            {agreementLabel ? (
              <label className="mt-6 flex items-start gap-3 text-xs leading-6 text-[color:var(--ui-color-muted)]">
                <Checkbox
                  checked={agreed}
                  onChange={(event) => onAgreementChange?.(event.target.checked)}
                />
                <span>{agreementLabel}</span>
              </label>
            ) : null}
            {actionNotice ? (
              <div className="mt-4 rounded-[1rem] border border-[rgba(217,119,6,0.18)] bg-[rgba(217,119,6,0.08)] px-4 py-3 text-sm leading-6 text-[#8a4b08]">
                {actionNotice}
              </div>
            ) : null}
            <div className="mt-6 flex flex-col gap-3">
              {estimateAction ? (
                <ActionButton
                  {...estimateAction}
                  variant={estimateAction.variant ?? "secondary"}
                  className={cn(
                    "w-full rounded-[1.1rem] py-4 text-base font-semibold",
                    estimateAction.className,
                  )}
                />
              ) : null}
              {orderAction ? (
                <ActionButton
                  {...orderAction}
                  className={cn(
                    "w-full rounded-[1.1rem] py-5 text-lg font-bold shadow-[0_18px_36px_-24px_rgba(0,88,188,0.4)]",
                    orderAction.className,
                  )}
                />
              ) : null}
            </div>
          </Panel>
          <Panel className="p-5">
            <p className="flex items-start gap-2 text-sm leading-6 text-[color:var(--ui-color-muted)]">
              <Info className="mt-0.5 size-4 shrink-0 text-[color:var(--ui-color-primary)]" />
              <span>
                {note ??
                  "제작 완료 후 배송까지 평균 3-5일이 소요됩니다. 주문 전에는 페이지 수와 배송지를 한 번 더 확인해 주세요."}
              </span>
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

export function MemberOrderHistoryPanel({
  eyebrow = "Orders",
  title,
  description,
  supportNote,
  showLookupCodeColumn = true,
  countLabel,
  showFooterNote = true,
  orders,
  emptyMessage,
  primaryAction,
  secondaryAction,
  className,
}: MemberOrderHistoryPanelProps) {
  return (
    <div className={cn("mx-auto flex w-full max-w-6xl flex-col gap-6", className)}>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            {eyebrow}
          </p>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[color:var(--ui-color-foreground)] md:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="text-sm leading-7 text-[color:var(--ui-color-muted)]">
              {description}
            </p>
          ) : null}
        </div>
        {(primaryAction || secondaryAction) ? (
          <div className="flex flex-wrap gap-3">
            {secondaryAction ? (
              <ActionButton
                {...secondaryAction}
                variant={secondaryAction.variant ?? "secondary"}
              />
            ) : null}
            {primaryAction ? <ActionButton {...primaryAction} /> : null}
          </div>
        ) : null}
      </div>

      <Panel className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-[rgba(226,232,240,0.9)] px-4 py-5 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[rgba(0,88,188,0.08)] text-[color:var(--ui-color-primary)]">
              <PackageCheck className="size-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[color:var(--ui-color-foreground)]">
                최근 주문 목록
              </p>
              <p className="text-xs text-[color:var(--ui-color-muted)]">
                최신 주문 접수일 기준으로 정렬됩니다.
              </p>
              {supportNote ? (
                <p className="mt-1 text-xs text-[color:var(--ui-color-muted)]">
                  {supportNote}
                </p>
              ) : null}
            </div>
          </div>
          <StatusPill tone="muted">{countLabel ?? `${orders.length}건`}</StatusPill>
        </div>
        {orders.length === 0 ? (
          <div className="px-4 py-10 text-sm leading-7 text-[color:var(--ui-color-muted)] md:px-6">
            {emptyMessage ?? "아직 확인할 주문이 없습니다."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[980px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">주문번호</TableHead>
                    <TableHead className="whitespace-nowrap">주문일</TableHead>
                    <TableHead className="whitespace-nowrap">책 정보</TableHead>
                    {showLookupCodeColumn ? (
                      <TableHead className="whitespace-nowrap">조회코드</TableHead>
                    ) : null}
                    <TableHead className="whitespace-nowrap">상태</TableHead>
                    <TableHead className="whitespace-nowrap">다음 안내</TableHead>
                    <TableHead className="whitespace-nowrap">작업</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.orderUid}>
                      <TableCell className="whitespace-nowrap font-semibold text-[color:var(--ui-color-foreground)]">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatOrderDate(order.placedAt)}
                      </TableCell>
                      <TableCell className="min-w-[16rem]">
                        <div className="flex flex-col gap-1">
                          <span className="font-semibold text-[color:var(--ui-color-foreground)]">
                            {order.title}
                          </span>
                          <span className="text-xs text-[color:var(--ui-color-muted)]">
                            {order.orderUid}
                          </span>
                        </div>
                      </TableCell>
                      {showLookupCodeColumn ? (
                        <TableCell className="whitespace-nowrap text-sm text-[color:var(--ui-color-muted)]">
                          회원 주문은 조회코드 없음
                        </TableCell>
                      ) : null}
                      <TableCell className="whitespace-nowrap">
                        <StatusPill
                          tone={
                            order.status === "shipped" ||
                              order.status === "delivered"
                              ? "success"
                              : order.status === "cancelled" ||
                                order.status === "error"
                                ? "warning"
                                : order.status === "confirmed" ||
                                  order.status === "in_production" ||
                                  order.status === "production_complete"
                                  ? "default"
                                  : "muted"
                          }
                        >
                          {formatOrderStatusLabel({
                            status: order.status,
                            rawStatusDisplay: order.rawStatusDisplay,
                          })}
                        </StatusPill>
                      </TableCell>
                      <TableCell className="min-w-[20rem] text-sm text-[color:var(--ui-color-muted)]">
                        <div className="flex flex-col gap-1">
                          <span>{order.nextStep ?? "-"}</span>
                          {(order.canCancel || order.canPatchShipping) ? (
                            <span className="text-xs">
                              {[
                                order.canCancel ? "주문 취소 가능" : null,
                                order.canPatchShipping ? "배송지 수정 가능" : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          ) : null}
                          {order.trackingNumber ? (
                            <span className="text-xs">
                              송장번호 {order.trackingNumber}
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="min-w-[12rem]">
                        {order.actions && order.actions.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {order.actions.map((action) => (
                              <ActionButton
                                key={action.label}
                                {...action}
                                variant={action.variant ?? "secondary"}
                                className={cn(
                                  "h-9 rounded-full px-3.5 text-[11px] font-bold tracking-[0.02em] shadow-none ring-1 ring-inset ring-transparent",
                                  action.className,
                                )}
                              />
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-[color:var(--ui-color-muted)]">
                            -
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </Panel>

      {showFooterNote ? (
        <Panel className="px-4 py-5 md:px-6">
          <p className="flex items-start gap-2 text-sm leading-6 text-[color:var(--ui-color-muted)]">
            <Truck className="mt-0.5 size-4 shrink-0 text-[color:var(--ui-color-primary)]" />
            <span>
              주문 제작 상품 특성상 상태가 순차적으로 갱신됩니다. 상세 조회가
              필요한 경우 비회원 주문 조회와 동일하게 주문번호 기반 추적도
              계속 지원합니다.
            </span>
          </p>
        </Panel>
      ) : null}
    </div>
  );
}
