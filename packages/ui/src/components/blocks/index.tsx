import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  CircleUserRound,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  ImageIcon,
  Info,
  KeyRound,
  LayoutGrid,
  LoaderCircle,
  Lock,
  Mail,
  Menu,
  MessageCircleMore,
  Pencil,
  Plus,
  ReceiptText,
  RefreshCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  WandSparkles,
  ZoomIn,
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

type BadgeTone = "default" | "success" | "muted" | "warning";

type Metric = {
  label: string;
  value: React.ReactNode;
  detail?: string;
};

type LinkItem = {
  label: string;
  href: string;
  description?: string;
  active?: boolean;
};

type StatItem = {
  label: string;
  value: React.ReactNode;
  detail?: string;
};

type TimelineItem = {
  label: string;
  detail?: string;
  tone?: "default" | "success" | "muted";
};

type WorkflowStep = 1 | 2 | 3 | 4 | 5;

type TopNavBarProps = {
  brand: string;
  links: LinkItem[];
  action?: ActionProps;
  secondaryAction?: ActionProps;
  compact?: boolean;
  className?: string;
};

type HeroSectionProps = {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  highlights?: string[];
  visual?: React.ReactNode;
  className?: string;
};

type UploadDropzoneProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  statusBanner?: React.ReactNode;
  txtLabel?: string;
  photoLabel?: string;
  txtHint?: string;
  photoHint?: string;
  onTxtFileChange?: React.ChangeEventHandler<HTMLInputElement>;
  onPhotoFilesChange?: React.ChangeEventHandler<HTMLInputElement>;
  onTxtFileSelect?: (file: File) => void | Promise<void>;
  onPhotoFilesSelect?: (files: File[]) => void | Promise<void>;
  txtSelectionSummary?: React.ReactNode;
  photoSelectionSummary?: React.ReactNode;
  preActionContent?: React.ReactNode;
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  workflowStep?: WorkflowStep;
  className?: string;
};

type GenerationStatusProps = {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  status: "idle" | "processing" | "ready" | "blocked";
  phaseLabel?: string;
  progress?: number;
  summary?: string;
  steps?: TimelineItem[];
  metrics?: Metric[];
  callout?: React.ReactNode;
  workflowStep?: WorkflowStep;
  className?: string;
};

type DraftCardProps = {
  eyebrow?: string;
  title: string;
  summary?: string;
  status?: string;
  updatedAt?: string;
  coverLabel?: string;
  metrics?: StatItem[];
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  className?: string;
};

type DraftPageEditorProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  pageTitle: string;
  dateLabel: string;
  body: string;
  notes?: string[];
  photoLabel?: string;
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  className?: string;
};

type MemberLoginFormProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  emailLabel?: string;
  passwordLabel?: string;
  rememberLabel?: string;
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  supportLinks?: LinkItem[];
  className?: string;
};

type OrderLookupFormProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  orderNumberLabel?: string;
  lookupCodeLabel?: string;
  orderNumberValue?: string;
  lookupCodeValue?: string;
  onOrderNumberChange?: (value: string) => void;
  onLookupCodeChange?: (value: string) => void;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  isSubmitting?: boolean;
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  result?: React.ReactNode;
  className?: string;
};

type OrderSummaryPanelProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  status?: string;
  orderNumber?: string;
  summary?: string;
  nextStep?: string;
  metrics?: Metric[];
  timeline?: TimelineItem[];
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  workflowStep?: WorkflowStep;
  className?: string;
};

type AccountDashboardProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  profile?: {
    name: string;
    email: string;
    status?: string;
  };
  stats?: StatItem[];
  draftItems?: Array<{
    id: string;
    title: string;
    status: string;
    updatedAt?: string;
    href?: string;
  }>;
  orderItems?: Array<{
    orderNumber: string;
    title: string;
    status: string;
    nextStep?: string;
    rawStatusDisplay?: string | null;
    rawStatusCode?: number | null;
    canCancel?: boolean;
    canPatchShipping?: boolean;
    trackingNumber?: string | null;
    actions?: ActionProps[];
    href?: string;
  }>;
  primaryAction?: ActionProps;
  secondaryAction?: ActionProps;
  className?: string;
};

const referenceImages = {
  hero: "https://lh3.googleusercontent.com/aida-public/AB6AXuCsqbBv2mTsvfzvGexYkshTfOdvuLBGVVhiPo9oH-pruUU1_deDqtNdlVKAoVzuOWTbIUAD_V-p45f72Gxpo5EIM_Fb4vtfUTSyi8JmW1m04bTytl7xRrOuVP-IMrm-ww3y3aCxZpB5cvyXcyki17E0F3GFhLLwGgRjNp6DuNslPAIWKc85OYJtHiGb92LbofVbFjB-G4f7RGMVEh3-hv5wF8i5_xH9TblP9qV_kw72WhK2954NYfU2j8RO7mn07-lCMkFZbYst0w",
  generation:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAWStw6JkylQePUfhfjT-mrCP1HO0NEb5XlNAgVpk4oD3uZPnFQegqXfzIdKfC2iFVaGY1OvhhB8hwDjb_1VqvwzzHbo5a43mo5hTo4etjJBtLLRKXg1TosiLvuZ934oAu2FTiX-jROkqguU6Y_QU_nxSbm0MjltJbXq1jj_0GkHns6ENT9bTfQUwMfB7MP_alk_XCTgqL2uw1ivUpFUyT3XJFaen3jrM9gGlb5jONT40jTDTfXmakD3_yHMVoY0OTRE6H7eQEteA",
  coverOne:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAntxpUj0P66OJQrsUGxYj1iM4zRpVfbG_3P_lJgkjkvZvDFF6Qt9f-2T45r5BazU6h85K2F91dA8sUt9bRpeeQFoXLfBMRJ8r56AvPU3TJivq24trJ8sJzy-6vY9fEP7WF5qRpvRlb-S8h9a-fa90b0ayDcv4p4FtHO69n4sUd9vOoHez2-WfAFxvR-2-yuv0qy7XTib0VSW5u4coVXREEdoBbXXGRQtZHAvryeK2mhlPfPbfrED5ZVCW5IJeXxgt6wYVUT3RO9Q",
  coverTwo:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAf0MghUOs-0nMS1POw8aFIFjd2cpDc-9fheWsjjO9fufwymNmrO7idHHiKLx8cDcy5pnYMOCtWHfGN5pBWHtNLqSyuyk0cvpvGYK0pQDxhObRkmYKiuzIne2gqWWAI9sgBGw2xifq0uUS7pYkiEDRtFG__LgwIOz8rVHBX3Ym3oA6mrf4zjnmj0OHrB2pehdfTNT52zLHFIM1liOqH4m_JyhKZQacUZ6j1pG_OuktOLFxZHVW-YZv1-lq0_I5Nn9ul6nsDRIH7jQ",
  editorHero:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuD3OR719hh_0Pi1kFYGGTo5qp53OuJFcobMOhtxIsMEwCNhUbU_p0ocJJq2eueFSYpu0EYNUDmZ2sVdZjaPsQ8pb54RxtDnTdaEmTorXlXPr7t98QctIunmxYcacDDBWuLL10QjPh_nS3PGW_uhmA_O4lod86LfKy9dhZSKCkSXIIUHjhNnxtrx5EIGiQF-tLP5_L_MF3rlnrlhj614-DK6Zt4srN82TkXHyBxWt-HIJEw5UmbICd2d2ZsmLAc0-dlaWM6l5CZfHw",
  editorPhoto:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAWFMJbDawhs4Am8Wvb8yrf1FPmvR-9GaCv5jWQxaWf58NGm1mph30nNwtq4mac3iZot1k4-r7D3Rv_30Zjd5rtSMpierWhaGdnjz6Y22EUjQqCb_wYZoWR0jQlB2B8Skda5y4uIAqsboC-VfedO8PkI3n49w7xKXeTlAcv9ojv7y4jlmgxwn4tb0chaPHHx3x3f79FOZU00LxYMNn4Bo_K0JNCEj_yFdHlZqc6Mb0W-RntzpX7Xl9csilq2aEEsjG2x0kjBmo-RQ",
  editorCoffeeOne:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDgdCE7bQ1mP8yKief8O8cD6qiNGuqsyAtYexbULkoQTadcZ4W0r06ttVyxMsag7ltVuYG5zWiw2OhB56laZsO4fnTS1C7gZ6oROxAnCyoTOxkYULrVMxT-BBKPcVORpTVJwbS28EEECBxOYU2b9BzVo-VH4wZ7P6J5V9AGBou0GqE9LhyvvwPOoVLtuBnJ70nzqodTX-m321pRmW7Rh5FlA_4Kk3RIRkh-KA6YD0QDB4J5D6d8uupBECbqlYsVQmDBoRwDHqKvSg",
  editorCoffeeTwo:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBZf6twHfQaVpljsaB4fzq0xv2PpEZXyGIggvH2N8Pj-0mqVaV0OHv7YoiqAZSXwk-Lmlqb15RBce5SGVR1J7PFAAzn4x4NyLN54zNiVQWLlBwfhqrssY48jkO2DCPfrqZc1dEeP_zlD14Lbxf2es4eOi0MiB-QXa3aTLLtAuGNjYTC17weJ5-jQiW8vaQ6gcIzYMJWNgFy67xPP2BUEBqLAJNouSmuWJtVTuwrEK2VDCils5leXXHb3FxFPQh06VB-nPD3Z95ygA",
  lookup:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuATFGngJ5_wpiGlr3MDmZVRvsFzbOQoMjiW-Auf4dPCNTLqaRU2STUA_rO0ARGWgsQWz9GF_z9YVkMugrqukLrWcRT9NvTMHQifSNnoNiBSb83-G_594dgh787ULjTKSg2IiKRqNrGW99kKEh0m296CElWfl-gEYO2ovsV6mLUYMwcVwWbBwcWx8m2fV46qzkfDgN1Mp_wbyILXYDgs67GaMA7VKq3hmFXVOlMVqERRrYPNpb1aHp3HFolHE1e5_WcB6tcKxeu3kQ",
  checkout:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBjI6lh355d9W51kCvhzmOLpAsVi3MfR2cwvSoO077T5r8JgRiIi0thTnoaGeUNBWtup-F5axfk814bXsDGyoj67vc0g01wf2EpXoZRmPb9y37SWSlqRTqjCgdU2-07KG6tsGD0FCD0wr_I675tPVW_Xewe_CAWB4AP2BxGZeLeNnj28K3OBZ7oKW5p8FQbtHNIq2U_pVgwGN6agy7PuHEEBu-Kc1wgOzRwnmS0HA0CB65XKJaEadLFt2g32GlZar7JXS4QfBF2Hg",
} as const;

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
    >
      {label}
    </Button>
  );
}

function StatusPill({
  tone = "default",
  children,
  className,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}) {
  const toneClassName =
    tone === "success"
      ? "bg-[rgba(0,105,73,0.12)] text-[color:var(--ui-color-success)]"
      : tone === "warning"
        ? "bg-[rgba(217,119,6,0.12)] text-[#b45309]"
        : tone === "muted"
          ? "bg-[var(--ui-color-surface-high)] text-[color:var(--ui-color-muted)]"
          : "bg-[rgba(0,88,188,0.1)] text-[color:var(--ui-color-primary)]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.12em]",
        toneClassName,
        className,
      )}
    >
      {children}
    </span>
  );
}

function GlassCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl bg-[rgba(255,255,255,0.82)] p-8 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.04)] backdrop-blur-xl",
        className,
      )}
    >
      {children}
    </div>
  );
}

function SurfaceCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl bg-[var(--ui-color-surface-lowest)] shadow-[0_8px_24px_-4px_rgba(0,0,0,0.04)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-sm font-semibold text-[color:var(--ui-color-muted)]">
      {children}
    </label>
  );
}

function ReferenceImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return <img src={src} alt={alt} className={className} />;
}

const BOOK_CREATION_FLOW_LABELS = [
  "업로드",
  "페이지 확인",
  "대화책 생성",
  "주문 전 확인",
  "주문 완료",
] as const;

export function BookCreationWorkflowStepper({
  currentStep,
  className,
}: {
  currentStep: WorkflowStep;
  className?: string;
}) {
  const labels = BOOK_CREATION_FLOW_LABELS;

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-5xl overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
      )}
    >
      <div
        className={cn(
          "relative flex min-w-[34rem] justify-between gap-4 px-4 py-2 sm:min-w-0",
          className,
        )}
      >
        <div className="absolute left-4 right-4 top-5 h-px -translate-y-1/2 bg-[var(--ui-color-surface-high)]" />
        {labels.map((label, index) => {
          const step = (index + 1) as WorkflowStep;
          const active = step === currentStep;

          return (
            <div
              key={label}
              className="relative flex min-w-[5.75rem] flex-col items-center gap-3"
            >
              <div
                className={cn(
                  "flex size-10 items-center justify-center rounded-full text-sm font-bold",
                  active
                    ? "bg-[color:var(--ui-color-primary)] text-white shadow-[0_8px_24px_-4px_rgba(0,88,188,0.2)]"
                    : "bg-[var(--ui-color-surface-high)] text-[color:var(--ui-color-muted)]",
                )}
              >
                {step}
              </div>
              <span
                className={cn(
                  "whitespace-nowrap text-xs sm:text-sm",
                  active
                    ? "font-bold text-[color:var(--ui-color-primary)]"
                    : "font-medium text-[color:var(--ui-color-muted)]",
                )}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Timeline({
  items,
  className,
}: {
  items: TimelineItem[];
  className?: string;
}) {
  return (
    <ol className={cn("grid gap-4", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl border border-[rgba(193,198,215,0.1)] bg-[var(--ui-color-surface-lowest)] p-6"
        >
          <div className="flex flex-col items-center gap-3 text-center">
            <div
              className={cn(
                "flex size-12 items-center justify-center rounded-full",
                item.tone === "success"
                  ? "bg-[rgba(0,88,188,0.1)] text-[color:var(--ui-color-primary)]"
                  : item.tone === "muted"
                    ? "bg-[var(--ui-color-surface-high)] text-[color:var(--ui-color-muted)]"
                    : "bg-[var(--ui-color-surface-high)] text-[color:var(--ui-color-muted)]",
              )}
            >
              {item.tone === "success" ? (
                <Sparkles className="size-6" />
              ) : item.tone === "muted" ? (
                <Eye className="size-6" />
              ) : (
                <FileText className="size-6" />
              )}
            </div>
            <span
              className={cn(
                "text-sm",
                item.tone === "success"
                  ? "font-bold text-[color:var(--ui-color-primary)]"
                  : "font-medium text-[color:var(--ui-color-muted)]",
              )}
            >
              {item.label}
            </span>
            {item.detail ? (
              <p className="text-xs leading-relaxed text-[color:var(--ui-color-muted)]">
                {item.detail}
              </p>
            ) : null}
          </div>
        </div>
      ))}
    </ol>
  );
}

function BookCover({
  src,
  alt,
  badge,
  badgeTone = "default",
}: {
  src: string;
  alt: string;
  badge?: string;
  badgeTone?: BadgeTone;
}) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden bg-[var(--ui-color-surface-muted)]">
      <ReferenceImage
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
      />
      {badge ? (
        <div className="absolute right-4 top-4">
          <StatusPill tone={badgeTone}>{badge}</StatusPill>
        </div>
      ) : null}
    </div>
  );
}

export function TopNavBar({
  brand,
  links,
  action,
  secondaryAction,
  compact = false,
  className,
}: TopNavBarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full bg-white/80 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.04)] backdrop-blur-xl",
        className,
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-[1200px] items-center justify-between px-8",
          compact ? "h-16" : "h-20",
        )}
      >
        <div className="text-xl font-bold tracking-tighter text-[color:var(--ui-color-foreground)]">
          {brand}
        </div>
        <nav className="hidden items-center gap-8 font-[var(--ui-font-family-display)] tracking-tight md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "font-medium transition-all duration-200 hover:-translate-y-0.5",
                link.active
                  ? "border-b-2 border-[color:var(--ui-color-primary)] font-bold text-[color:var(--ui-color-primary)]"
                  : "text-[color:var(--ui-color-muted)] hover:text-[color:var(--ui-color-foreground)]",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          {secondaryAction && action ? (
            <ActionButton
              {...secondaryAction}
              variant={secondaryAction.variant ?? "secondary"}
              className="hidden md:inline-flex"
            />
          ) : null}
          {action ? (
            <ActionButton
              {...action}
              variant={action.variant ?? "default"}
              className="px-6 py-2.5"
            />
          ) : secondaryAction ? (
            <ActionButton
              {...secondaryAction}
              variant={secondaryAction.variant ?? "default"}
              className="px-6 py-2.5"
            />
          ) : null}
          <button
            className="inline-flex p-2 text-[color:var(--ui-color-muted)] md:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>
    </header>
  );
}

export function HeroSection({
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  highlights,
  visual,
  className,
}: HeroSectionProps) {
  return (
    <section
      className={cn("relative overflow-hidden px-4 pb-10 pt-16 md:px-8 md:pb-16 md:pt-24", className)}
    >
      <div className="mx-auto max-w-[1200px] text-center">
        {eyebrow ? (
          <span className="mb-6 inline-flex rounded-full bg-[rgba(0,112,235,0.1)] px-4 py-1.5 text-sm font-semibold tracking-wider text-[color:var(--ui-color-primary)]">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] text-[color:var(--ui-color-foreground)] md:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mx-auto mt-8 max-w-2xl text-sm text-[color:var(--ui-color-muted)]">
            {description}
          </p>
        ) : null}
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row md:mt-12 md:gap-4">
          {primaryAction ? (
            <ActionButton
              {...primaryAction}
              className="rounded-xl px-8 py-4 text-base font-bold text-white md:px-10 md:py-5 md:text-lg"
            />
          ) : null}
          {secondaryAction ? (
            <ActionButton
              {...secondaryAction}
              variant={secondaryAction.variant ?? "secondary"}
              className="rounded-xl px-8 py-4 text-base font-bold md:px-10 md:py-5 md:text-lg"
            />
          ) : null}
        </div>
        {highlights && highlights.length > 0 ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-[color:var(--ui-color-muted)]">
            {highlights.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="mx-auto mt-12 max-w-[1000px] overflow-hidden rounded-xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] md:mt-20">
        {visual ?? (
          <ReferenceImage
            src={referenceImages.hero}
            alt="Modern aesthetic photobook lying on a clean white desk with soft sunlight."
            className="h-[400px] w-full object-cover"
          />
        )}
      </div>
    </section>
  );
}

export function UploadDropzone({
  eyebrow,
  title,
  description,
  statusBanner,
  txtLabel = ".txt 파일 업로드",
  photoLabel = "사진 업로드",
  txtHint = "카카오톡 대화 내보내기 파일 (필수)",
  photoHint = "최대 100장 (선택)",
  onTxtFileChange,
  onPhotoFilesChange,
  onTxtFileSelect,
  onPhotoFilesSelect,
  txtSelectionSummary,
  photoSelectionSummary,
  preActionContent,
  primaryAction,
  secondaryAction,
  workflowStep = 1,
  className,
}: UploadDropzoneProps) {
  function handleTxtInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file && onTxtFileSelect) {
      void onTxtFileSelect(file);
      return;
    }

    onTxtFileChange?.(event);
  }

  function handlePhotoInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    if (files.length > 0 && onPhotoFilesSelect) {
      void onPhotoFilesSelect(files);
      return;
    }

    onPhotoFilesChange?.(event);
  }

  function handleTxtDrop(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    const file = Array.from(event.dataTransfer.files).find((candidate) => {
      const lowerName = candidate.name.toLowerCase();

      return (
        candidate.type === "text/plain" ||
        candidate.type === "text/csv" ||
        lowerName.endsWith(".txt") ||
        lowerName.endsWith(".csv")
      );
    });

    if (!file) {
      return;
    }

    if (onTxtFileSelect) {
      void onTxtFileSelect(file);
    }
  }

  function handlePhotoDrop(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files).filter((candidate) =>
      candidate.type.startsWith("image/"),
    );

    if (files.length === 0) {
      return;
    }

    if (onPhotoFilesSelect) {
      void onPhotoFilesSelect(files);
    }
  }

  return (
    <section
      className={cn(
        "mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-10 md:gap-12 md:px-6 md:py-12",
        className,
      )}
    >
      <BookCreationWorkflowStepper currentStep={workflowStep} />
      <div className="flex flex-col gap-4 text-center">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-3xl font-extrabold tracking-tight text-[color:var(--ui-color-foreground)] md:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mx-auto max-w-3xl leading-relaxed text-[color:var(--ui-color-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {statusBanner ? <div>{statusBanner}</div> : null}
      <div className="grid min-h-[400px] gap-4 md:gap-6 md:grid-cols-2">
        <label
          className="group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[rgba(0,88,188,0.2)] bg-[var(--ui-color-surface-lowest)] p-6 text-center shadow-[0_8px_24px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:border-[color:var(--ui-color-primary)] hover:bg-[rgba(0,88,188,0.05)] md:p-8"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleTxtDrop}
        >
          <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-[rgba(173,198,255,0.3)] transition-transform duration-300 group-hover:scale-110">
            <FileText className="size-8 text-[color:var(--ui-color-primary)]" />
          </div>
          <h3 className="mb-2 text-lg font-bold text-[color:var(--ui-color-foreground)]">
            {txtLabel}
          </h3>
          <p className="mb-6 text-sm text-[color:var(--ui-color-muted)]">
            {txtHint}
          </p>
          <div className="rounded-full bg-[color:var(--ui-color-primary)] px-6 py-2.5 text-sm font-semibold text-white transition-all group-hover:shadow-lg group-hover:shadow-[rgba(0,88,188,0.25)]">
            파일 선택하기
          </div>
          <input
            className="absolute inset-0 cursor-pointer opacity-0"
            type="file"
            accept=".txt,.csv,text/plain,text/csv"
            onChange={handleTxtInputChange}
          />
          {txtSelectionSummary ? (
            <div className="mt-4 rounded-xl bg-white/80 px-4 py-3 text-xs leading-6 text-[color:var(--ui-color-muted)]">
              {txtSelectionSummary}
            </div>
          ) : null}
        </label>
        <label
          className="group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[rgba(193,198,215,0.3)] bg-[var(--ui-color-surface-lowest)] p-6 text-center shadow-[0_8px_24px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:border-[color:var(--ui-color-primary)] hover:bg-[rgba(0,88,188,0.05)] md:p-8"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handlePhotoDrop}
        >
          <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-[var(--ui-color-surface-high)] transition-transform duration-300 group-hover:scale-110 group-hover:bg-[rgba(173,198,255,0.3)]">
            <ImageIcon className="size-8 text-[color:var(--ui-color-muted)] group-hover:text-[color:var(--ui-color-primary)]" />
          </div>
          <h3 className="mb-2 text-lg font-bold text-[color:var(--ui-color-foreground)]">
            {photoLabel}
          </h3>
          <p className="mb-6 text-sm text-[color:var(--ui-color-muted)]">
            {photoHint}
          </p>
          <div className="rounded-full bg-[var(--ui-color-surface-high)] px-6 py-2.5 text-sm font-semibold text-[color:var(--ui-color-muted)] transition-all group-hover:bg-[color:var(--ui-color-primary)] group-hover:text-white">
            사진 선택하기
          </div>
          <input
            className="absolute inset-0 cursor-pointer opacity-0"
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoInputChange}
          />
          {photoSelectionSummary ? (
            <div className="mt-4 rounded-xl bg-white/80 px-4 py-3 text-xs leading-6 text-[color:var(--ui-color-muted)]">
              {photoSelectionSummary}
            </div>
          ) : null}
        </label>
      </div>
      <div className="rounded-xl bg-[rgba(243,244,245,0.9)] p-5 md:p-8">
        <div className="mb-6 flex items-center gap-3 text-[color:var(--ui-color-primary)]">
          <HelpCircle className="size-5" />
          <h4 className="font-bold tracking-tight">
            카카오톡 대화 내보내는 방법
          </h4>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            "대화방 우측 상단 메뉴(≡)를 누릅니다.",
            "우측 하단 설정 아이콘을 클릭합니다.",
            "'대화 내용 내보내기' > '텍스트만 보내기'를 선택하세요.",
          ].map((item, index) => (
            <div key={item} className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[color:var(--ui-color-primary)]">
                Step 0{index + 1}
              </span>
              <p className="text-sm leading-snug text-[color:var(--ui-color-foreground)]">
                {item}
              </p>
            </div>
          ))}
        </div>
      </div>
      {preActionContent ? <div>{preActionContent}</div> : null}
      <div className="flex flex-col items-center gap-6 pt-8">
        {primaryAction ? (
          <ActionButton
            {...primaryAction}
            className="rounded-full px-12 py-5 text-lg font-bold shadow-[0_8px_24px_-4px_rgba(0,88,188,0.3)] hover:-translate-y-1"
          />
        ) : null}
        {secondaryAction ? (
          <ActionButton
            {...secondaryAction}
            variant={secondaryAction.variant ?? "secondary"}
            className="rounded-full px-8 py-3"
          />
        ) : null}
        <div className="flex items-center gap-2 text-[color:var(--ui-color-success)]">
          <ShieldCheck className="size-4" />
          <span className="text-xs font-medium">
            업로드한 대화는 페이지 확인과 책 만들기 처리에 사용됩니다.
          </span>
        </div>
      </div>
    </section>
  );
}

export function GenerationStatus({
  eyebrow,
  title,
  description,
  status,
  phaseLabel,
  progress = 0,
  summary,
  steps,
  metrics,
  callout,
  workflowStep,
  className,
}: GenerationStatusProps) {
  const percentage = Math.max(0, Math.min(progress, 100));
  const resolvedPhaseLabel =
    phaseLabel ??
    (status === "ready"
      ? "회고록 초안 제작"
      : status === "blocked"
        ? "환경 확인 필요"
        : "대화 분석 중...");
  const renderedSteps =
    steps && steps.length > 0
      ? steps.slice(0, 3)
      : [
        { label: "대화 분석 중", tone: "success" as const },
        { label: "에피소드 생성 중", tone: "muted" as const },
        { label: "회고록 초안 제작", tone: "muted" as const },
      ];

  return (
    <section
      className={cn(
        "relative mx-auto w-full max-w-4xl px-6 py-16",
        className,
      )}
    >
      <div className="absolute inset-0 -z-10 flex items-center justify-center">
        <div className="size-96 rounded-full bg-[rgba(0,88,188,0.1)] blur-[120px]" />
        <div className="absolute size-64 translate-x-[-5rem] translate-y-10 rounded-full bg-[rgba(0,105,73,0.08)] blur-[80px]" />
      </div>
      {workflowStep ? (
        <BookCreationWorkflowStepper currentStep={workflowStep} />
      ) : null}
      <div className="mx-auto mt-12 flex max-w-2xl flex-col gap-12 text-center">
        <div className="flex flex-col gap-4">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-4xl font-bold tracking-[-0.02em] text-[color:var(--ui-color-foreground)] md:text-5xl">
            {title}
          </h1>
          <p className="text-lg tracking-tight text-[color:var(--ui-color-muted)]">
            {description ??
              "AI가 당신의 대화 속 숨겨진 이야기를 찾아내고 있습니다."}
          </p>
        </div>
        <GlassCard className="relative overflow-hidden rounded-[2rem] p-10 shadow-[0_8px_32px_-4px_rgba(0,0,0,0.06)]">
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(0,88,188,1) 1px, transparent 0)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="relative z-10 flex flex-col gap-10">
            <div className="flex flex-col gap-6">
              <div className="flex items-end justify-between gap-4 text-left">
                <div>
                  <span className="text-sm font-bold uppercase tracking-wider text-[color:var(--ui-color-primary)]">
                    Current Phase
                  </span>
                  <p className="mt-1 text-2xl font-bold text-[color:var(--ui-color-foreground)]">
                    {resolvedPhaseLabel}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-bold text-[color:var(--ui-color-primary)] tabular-nums">
                    {percentage}%
                  </span>
                </div>
              </div>
              <div className="h-4 w-full overflow-hidden rounded-full bg-[var(--ui-color-surface-high)]">
                <div
                  className="relative h-full bg-[color:var(--ui-color-primary)] shadow-[0_0_18px_rgba(0,88,188,0.25)] transition-all duration-700"
                  style={{ width: `${percentage}%` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                </div>
              </div>
              {summary ? (
                <p className="text-sm text-[color:var(--ui-color-muted)]">
                  {summary}
                </p>
              ) : null}
            </div>
            <Timeline items={renderedSteps} className="md:grid-cols-3" />
            {metrics && metrics.length > 0 ? (
              <div className="grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
                {metrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-[1.25rem] border border-white/70 bg-white/80 p-4 shadow-[0_8px_24px_-10px_rgba(0,18,44,0.12)] backdrop-blur-sm"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--ui-color-muted)]">
                      {metric.label}
                    </p>
                    <p className="mt-2 text-sm font-semibold leading-6 text-[color:var(--ui-color-foreground)]">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </GlassCard>
      </div>
    </section>
  );
}

export function DraftCard({
  eyebrow,
  title,
  summary,
  status = "draft",
  updatedAt,
  coverLabel,
  metrics,
  primaryAction,
  secondaryAction,
  className,
}: DraftCardProps) {
  const ready = status === "ready";

  return (
    <article
      className={cn(
        "group overflow-hidden rounded-xl bg-[var(--ui-color-surface-lowest)] shadow-[0_8px_24px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
        className,
      )}
    >
      <BookCover
        src={ready ? referenceImages.coverOne : referenceImages.coverTwo}
        alt={coverLabel ?? "Memoir cover preview"}
        badge={ready ? "FINISHED" : "DRAFT"}
        badgeTone={ready ? "success" : "default"}
      />
      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-col gap-2">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--ui-color-primary)]">
              {eyebrow}
            </p>
          ) : null}
          <h3 className="text-lg font-bold text-[color:var(--ui-color-foreground)]">
            {title}
          </h3>
          {updatedAt ? (
            <p className="text-sm text-[color:var(--ui-color-muted)]">
              {ready ? "최종 수정일" : "작성 중"}: {updatedAt}
            </p>
          ) : null}
          {summary ? (
            <p className="text-sm leading-relaxed text-[color:var(--ui-color-muted)]">
              {summary}
            </p>
          ) : null}
        </div>
        {metrics && metrics.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {metrics.slice(0, 2).map((metric) => (
              <div
                key={metric.label}
                className="rounded-lg bg-[var(--ui-color-surface-muted)] p-4"
              >
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[color:var(--ui-color-muted)]">
                  {metric.label}
                </p>
                <p className="mt-2 text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                  {metric.value}
                </p>
              </div>
            ))}
          </div>
        ) : null}
        <div className="flex flex-col gap-3">
          {primaryAction ? (
            <ActionButton
              {...primaryAction}
              variant={ready ? "secondary" : "default"}
              className="w-full justify-center rounded-xl py-3 font-bold"
            />
          ) : null}
          {secondaryAction ? (
            <ActionButton
              {...secondaryAction}
              variant={secondaryAction.variant ?? "secondary"}
              className="w-full justify-center rounded-xl py-3 font-bold"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function DraftPageEditor({
  eyebrow,
  title,
  description,
  pageTitle,
  dateLabel,
  body,
  notes,
  photoLabel,
  primaryAction,
  secondaryAction,
  className,
}: DraftPageEditorProps) {
  return (
    <section
      className={cn(
        "mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-10 px-8 py-10 lg:grid-cols-12",
        className,
      )}
    >
      <section className="space-y-8 lg:col-span-7">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            {eyebrow ? (
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--ui-color-primary)]">
                {eyebrow}
              </p>
            ) : null}
            <h2 className="text-2xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
              {title}
            </h2>
            {description ? (
              <p className="text-sm text-[color:var(--ui-color-muted)]">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex gap-2">
            <button className="rounded-full p-2 transition-colors hover:bg-[var(--ui-color-surface-high)]">
              <LayoutGrid className="size-5 text-[color:var(--ui-color-muted)]" />
            </button>
            <button className="rounded-full p-2 transition-colors hover:bg-[var(--ui-color-surface-high)]">
              <ZoomIn className="size-5 text-[color:var(--ui-color-muted)]" />
            </button>
          </div>
        </div>
        <div className="flex max-h-[calc(100vh-220px)] flex-col gap-12 overflow-y-auto pr-4">
          <div className="group relative">
            <div className="absolute -left-12 top-0 bottom-0 hidden flex-col items-center justify-center gap-4 opacity-0 transition-opacity group-hover:opacity-100 lg:flex">
              <button className="flex size-10 items-center justify-center rounded-full bg-white/80 shadow-sm transition-all hover:bg-white">
                <Plus className="size-4 text-[color:var(--ui-color-muted)]" />
              </button>
              <button className="flex size-10 items-center justify-center rounded-full bg-white/80 shadow-sm transition-all hover:bg-white">
                <EyeOff className="size-4 text-[color:var(--ui-color-muted)]" />
              </button>
            </div>
            <div className="flex aspect-[3/4] flex-col overflow-hidden rounded-sm border-l-4 border-[var(--ui-color-surface-muted)] bg-white p-12 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.18)] ring-4 ring-[color:var(--ui-color-primary)] ring-offset-8">
              <div className="mb-12 flex items-start justify-between">
                <span className="text-xs font-medium uppercase tracking-[0.3em] text-[color:var(--ui-color-muted)]">
                  Episode 01
                </span>
                <span className="text-xs font-medium text-[color:var(--ui-color-muted)]">
                  P. 1
                </span>
              </div>
              <h3 className="mb-6 text-3xl font-bold leading-snug tracking-tight text-[color:var(--ui-color-foreground)]">
                {pageTitle}
              </h3>
              <div className="mb-8 aspect-square w-full overflow-hidden rounded-lg bg-[var(--ui-color-surface-muted)]">
                <ReferenceImage
                  src={referenceImages.editorHero}
                  alt={photoLabel ?? "Selected draft page image"}
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="text-lg leading-relaxed text-[color:var(--ui-color-muted)]">
                {body}
              </p>
            </div>
          </div>
          <div className="relative opacity-60 transition-opacity hover:opacity-100">
            <div className="flex aspect-[3/4] flex-col overflow-hidden rounded-sm border-l-4 border-[var(--ui-color-surface-muted)] bg-white p-12 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.12)]">
              <div className="mb-12 flex items-start justify-between">
                <span className="text-xs font-medium uppercase tracking-[0.3em] text-[color:var(--ui-color-muted)]">
                  Episode 02
                </span>
                <span className="text-xs font-medium text-[color:var(--ui-color-muted)]">
                  P. 2
                </span>
              </div>
              <h3 className="mb-6 text-3xl font-bold leading-snug tracking-tight text-[color:var(--ui-color-foreground)]">
                비 오는 날의 한남동 산책
              </h3>
              <p className="mb-8 text-lg leading-relaxed text-[color:var(--ui-color-muted)]">
                촉촉하게 젖은 거리를 우산 하나로 함께 걸으며 찾았던 작고 조용한
                카페.
              </p>
              <div className="mt-auto grid grid-cols-2 gap-4">
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-[var(--ui-color-surface-muted)]">
                  <ReferenceImage
                    src={referenceImages.editorCoffeeOne}
                    alt="Cafe interior"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-[var(--ui-color-surface-muted)]">
                  <ReferenceImage
                    src={referenceImages.editorCoffeeTwo}
                    alt="Coffee cups"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <aside className="lg:col-span-5">
        <GlassCard className="sticky top-28 flex flex-col gap-8 p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <h3 className="text-xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
                페이지 편집
              </h3>
              <p className="text-sm text-[color:var(--ui-color-muted)]">
                {pageTitle} 페이지 내용을 조정합니다.
              </p>
            </div>
            <div className="flex gap-2">
              <button className="flex flex-col items-center gap-1 text-[10px] text-[color:var(--ui-color-muted)] transition-colors hover:text-[color:var(--ui-color-primary)]">
                <div className="flex size-10 items-center justify-center rounded-xl bg-[rgba(243,244,245,1)]">
                  <WandSparkles className="size-4" />
                </div>
                템플릿
              </button>
              <button className="flex flex-col items-center gap-1 text-[10px] text-[color:var(--ui-color-muted)] transition-colors hover:text-red-500">
                <div className="flex size-10 items-center justify-center rounded-xl bg-[rgba(243,244,245,1)]">
                  <EyeOff className="size-4" />
                </div>
                삭제
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <FieldLabel>에피소드 제목</FieldLabel>
                <StatusPill tone="success" className="px-2 py-0.5 text-[10px]">
                  AI 생성됨
                </StatusPill>
              </div>
              <Input defaultValue={pageTitle} />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <FieldLabel>날짜</FieldLabel>
                <StatusPill tone="muted" className="px-2 py-0.5 text-[10px]">
                  사용자 수정됨
                </StatusPill>
              </div>
              <div className="relative">
                <Input defaultValue={dateLabel} className="pr-12" />
                <CalendarDays className="absolute right-4 top-1/2 size-4 -translate-y-1/2 text-[color:var(--ui-color-muted)]" />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <FieldLabel>요약된 대화 내용</FieldLabel>
                <StatusPill tone="success" className="px-2 py-0.5 text-[10px]">
                  AI 생성됨
                </StatusPill>
              </div>
              <Textarea rows={5} defaultValue={body} />
              <div className="flex justify-end">
                <button className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[color:var(--ui-color-primary)] transition-colors hover:bg-[rgba(0,88,188,0.05)]">
                  <RefreshCcw className="size-3.5" />
                  AI로 다시 요약하기
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <FieldLabel>대표 사진</FieldLabel>
              <div className="group relative aspect-video overflow-hidden rounded-xl bg-[var(--ui-color-surface-high)]">
                <ReferenceImage
                  src={referenceImages.editorPhoto}
                  alt={photoLabel ?? "Hero photo"}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <button className="rounded-full bg-white/20 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition-all hover:bg-white/30">
                    사진 변경
                  </button>
                  <button className="rounded-full bg-white/20 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition-all hover:bg-white/30">
                    편집
                  </button>
                </div>
              </div>
            </div>
            {notes && notes.length > 0 ? (
              <div className="flex flex-col gap-3">
                <FieldLabel>편집 메모</FieldLabel>
                {notes.map((note) => (
                  <div
                    key={note}
                    className="rounded-xl bg-[rgba(243,244,245,0.9)] px-4 py-3 text-sm leading-relaxed text-[color:var(--ui-color-muted)]"
                  >
                    {note}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          <div className="flex gap-3 border-t border-[rgba(193,198,215,0.2)] pt-6">
            {secondaryAction ? (
              <ActionButton
                {...secondaryAction}
                variant={secondaryAction.variant ?? "secondary"}
                className="flex-1 rounded-xl py-3.5 font-semibold"
              />
            ) : null}
            {primaryAction ? (
              <ActionButton
                {...primaryAction}
                className="flex-1 rounded-xl py-3.5 font-semibold shadow-lg hover:-translate-y-0.5"
              />
            ) : null}
          </div>
        </GlassCard>
      </aside>
    </section>
  );
}

export function MemberLoginForm({
  eyebrow,
  title,
  description,
  emailLabel = "이메일 주소",
  passwordLabel = "비밀번호",
  rememberLabel = "로그인 상태 유지",
  primaryAction,
  secondaryAction,
  supportLinks,
  className,
}: MemberLoginFormProps) {
  return (
    <section
      className={cn(
        "relative mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-[440px] flex-col justify-center gap-6 px-4 py-12 md:gap-8 md:px-6 md:py-16",
        className,
      )}
    >
      <div className="absolute left-1/2 top-1/2 -z-10 size-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(0,88,188,0.05)] blur-[120px]" />
      <div className="flex flex-col gap-3 text-center">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-[color:var(--ui-color-foreground)] md:text-4xl">
          {title}
        </h1>
        <p className="font-medium tracking-tight text-[color:var(--ui-color-muted)]">
          {description ?? "카카오톡 대화 회고록에 오신 것을 환영합니다"}
        </p>
      </div>
      <div className="rounded-xl bg-[rgba(255,255,255,0.82)] p-6 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.04)] backdrop-blur-xl md:p-10">
        <form className="flex flex-col gap-6">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <FieldLabel>{emailLabel}</FieldLabel>
              <div className="group relative">
                <Mail className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[color:var(--ui-color-muted)] transition-colors group-focus-within:text-[color:var(--ui-color-primary)]" />
                <Input
                  type="email"
                  placeholder="example@email.com"
                  autoComplete="email"
                  className="border-0 bg-[rgba(243,244,245,1)] py-4 pl-12 pr-4"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <FieldLabel>{passwordLabel}</FieldLabel>
              <div className="group relative">
                <Lock className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[color:var(--ui-color-muted)] transition-colors group-focus-within:text-[color:var(--ui-color-primary)]" />
                <Input
                  type="password"
                  placeholder="비밀번호를 입력하세요"
                  autoComplete="current-password"
                  className="border-0 bg-[rgba(243,244,245,1)] py-4 pl-12 pr-4"
                />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between py-1">
            <label className="group flex cursor-pointer items-center gap-3">
              <Checkbox />
              <span className="text-sm font-medium text-[color:var(--ui-color-muted)] transition-colors group-hover:text-[color:var(--ui-color-foreground)]">
                {rememberLabel}
              </span>
            </label>
            {secondaryAction?.href ? (
              <Link
                href={secondaryAction.href}
                className="text-sm font-semibold text-[color:var(--ui-color-primary)] transition-colors hover:text-[color:var(--ui-color-primary-container)]"
              >
                {secondaryAction.label}
              </Link>
            ) : null}
          </div>
          {primaryAction ? (
            <ActionButton
              {...primaryAction}
              className="w-full rounded-xl py-4 text-lg font-bold shadow-[0_8px_24px_-4px_rgba(0,88,188,0.2)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-4px_rgba(0,88,188,0.3)]"
            />
          ) : null}
        </form>
        <div className="mt-8 flex flex-col items-center gap-4 border-t border-[rgba(193,198,215,0.15)] pt-8">
          {supportLinks && supportLinks.length > 0 ? (
            <>
              <p className="text-sm font-medium text-[color:var(--ui-color-muted)]">
                아직 계정이 없으신가요?
              </p>
              {supportLinks.slice(0, 1).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-2 font-bold text-[color:var(--ui-color-foreground)] transition-colors hover:text-[color:var(--ui-color-primary)]"
                >
                  {item.label}
                  <ArrowRight className="size-4" />
                </Link>
              ))}
            </>
          ) : null}
        </div>
      </div>
      <p className="px-4 text-center text-xs leading-relaxed text-[color:var(--ui-color-muted)]">
        계속함으로써 귀하는 카카오톡 대화 회고록의 이용약관 및
        개인정보처리방침에 동의하게 됩니다.
      </p>
    </section>
  );
}

export function OrderLookupForm({
  eyebrow,
  title,
  description,
  orderNumberLabel = "주문번호",
  lookupCodeLabel = "조회코드",
  orderNumberValue,
  lookupCodeValue,
  onOrderNumberChange,
  onLookupCodeChange,
  onSubmit,
  isSubmitting = false,
  primaryAction,
  secondaryAction,
  result,
  className,
}: OrderLookupFormProps) {
  return (
    <section
      className={cn(
        "mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-10 md:gap-12 md:px-6 md:py-12",
        className,
      )}
    >
      <div className="flex flex-col gap-4 text-center">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-3xl font-extrabold tracking-tighter text-[color:var(--ui-color-foreground)] md:text-5xl">
          {title}
        </h1>
        <p className="text-base text-[color:var(--ui-color-muted)] md:text-lg">
          {description ?? "소중한 추억이 담긴 회고록의 배송 상태를 확인하세요."}
        </p>
      </div>
      <div className="grid items-start gap-6 md:grid-cols-5 md:gap-8">
        <GlassCard className="p-5 md:col-span-3 md:p-8">
          <form className="flex flex-col gap-6 md:gap-8" onSubmit={onSubmit}>
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <FieldLabel>{orderNumberLabel}</FieldLabel>
                <div className="relative">
                  <Input
                    placeholder="주문 시 발급된 번호를 입력해 주세요"
                    className="border-0 bg-[rgba(243,244,245,1)] py-4 pr-12"
                    aria-label={orderNumberLabel}
                    value={orderNumberValue}
                    onChange={
                      onOrderNumberChange
                        ? (event) => onOrderNumberChange(event.target.value)
                        : undefined
                    }
                  />
                  <ReceiptText className="absolute right-4 top-1/2 size-5 -translate-y-1/2 text-[color:var(--ui-color-muted)]" />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <FieldLabel>{lookupCodeLabel}</FieldLabel>
                <div className="relative">
                  <Input
                    type="password"
                    placeholder="비회원용 조회코드를 입력해 주세요"
                    className="border-0 bg-[rgba(243,244,245,1)] py-4 pr-12"
                    aria-label={lookupCodeLabel}
                    value={lookupCodeValue}
                    onChange={
                      onLookupCodeChange
                        ? (event) => onLookupCodeChange(event.target.value)
                        : undefined
                    }
                  />
                  <KeyRound className="absolute right-4 top-1/2 size-5 -translate-y-1/2 text-[color:var(--ui-color-muted)]" />
                </div>
              </div>
            </div>
            {primaryAction ? (
              primaryAction.href ? (
                <ActionButton
                  {...primaryAction}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-5 text-lg font-bold shadow-[0_8px_24px_-4px_rgba(0,88,188,0.3)] hover:-translate-y-1"
                />
              ) : (
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  variant={primaryAction.variant}
                  className={cn(
                    "flex w-full items-center justify-center gap-2 rounded-xl py-5 text-lg font-bold shadow-[0_8px_24px_-4px_rgba(0,88,188,0.3)] hover:-translate-y-1",
                    primaryAction.className,
                  )}
                >
                  {primaryAction.label}
                </Button>
              )
            ) : null}
          </form>
        </GlassCard>
        <div className="flex flex-col gap-6 md:col-span-2">
          <SurfaceCard className="border border-[rgba(193,198,215,0.15)] p-5 md:p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-[rgba(216,226,255,1)] text-[color:var(--ui-color-primary)]">
                <Info className="size-5" />
              </div>
              <h3 className="font-bold text-[color:var(--ui-color-foreground)]">
                코드 안내
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[color:var(--ui-color-muted)]">
              이메일 확인 메일과 카카오 알림톡 발송은 현재 준비 중입니다.
              지금은 주문 완료 직후 화면에서 주문번호와 조회코드를 직접 확인해
              주세요.
            </p>
            <div className="mt-4 flex flex-col gap-3 border-t border-[rgba(193,198,215,0.1)] pt-4">
              <div className="flex gap-3">
                <Mail className="mt-1 size-4 text-[color:var(--ui-color-primary)]" />
                <div>
                  <p className="text-sm font-bold text-[color:var(--ui-color-foreground)]">
                    이메일 확인 (준비중)
                  </p>
                  <p className="text-xs text-[color:var(--ui-color-muted)]">
                    주문 확인 메일 발송 기능은 아직 연결되지 않았습니다.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <MessageCircleMore className="mt-1 size-4 text-[color:var(--ui-color-primary)]" />
                <div>
                  <p className="text-sm font-bold text-[color:var(--ui-color-foreground)]">
                    카카오 알림톡 (준비중)
                  </p>
                  <p className="text-xs text-[color:var(--ui-color-muted)]">
                    알림톡 발송 기능은 아직 연결되지 않았습니다.
                  </p>
                </div>
              </div>
            </div>
          </SurfaceCard>
          <div className="rounded-xl bg-[rgba(243,244,245,1)] p-6">
            <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-[color:var(--ui-color-foreground)]">
              <HelpCircle className="size-4" />
              문제가 발생했나요?
            </h4>
            <p className="mb-4 text-xs text-[color:var(--ui-color-muted)]">
              코드를 분실하셨거나 조회가 되지 않는 경우 고객센터로 문의해
              주세요.
            </p>
            {secondaryAction?.href ? (
              <Link
                href={secondaryAction.href}
                className="inline-flex items-center gap-1 text-sm font-bold text-[color:var(--ui-color-primary)] hover:underline"
              >
                {secondaryAction.label}
                <ArrowRight className="size-3.5" />
              </Link>
            ) : null}
          </div>
        </div>
      </div>
      {result ? <div>{result}</div> : null}
      <div className="relative h-48 overflow-hidden rounded-xl shadow-xl md:h-64">
        <ReferenceImage
          src={referenceImages.lookup}
          alt="Modern minimalist home office desk with a laptop."
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 flex items-center bg-gradient-to-r from-[rgba(0,88,188,0.4)] to-transparent px-12 text-white">
          <div>
            <p className="mb-1 text-sm font-medium opacity-80">
              당신의 대화가 책이 됩니다.
            </p>
            <p className="text-2xl font-bold">
              회고록 제작 현황을 지금 확인해 보세요.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function OrderSummaryPanel({
  eyebrow,
  title,
  description,
  status = "processing",
  orderNumber,
  summary,
  nextStep,
  metrics,
  timeline,
  primaryAction,
  secondaryAction,
  workflowStep,
  className,
}: OrderSummaryPanelProps) {
  const detailedCheckout = Boolean(
    orderNumber || (metrics && metrics.length >= 2),
  );

  if (!detailedCheckout) {
    return (
      <GlassCard className={cn("flex flex-col gap-6 p-8", className)}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            {eyebrow ? (
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
                {eyebrow}
              </p>
            ) : null}
            <h3 className="text-2xl font-bold tracking-[-0.02em] text-[color:var(--ui-color-foreground)]">
              {title}
            </h3>
            {description ? (
              <p className="max-w-2xl text-sm leading-7 text-[color:var(--ui-color-muted)]">
                {description}
              </p>
            ) : null}
          </div>
          <StatusPill tone={status === "confirmed" ? "success" : "default"}>
            {status}
          </StatusPill>
        </div>
        {summary ? (
          <div className="rounded-xl bg-[rgba(243,244,245,0.9)] p-6">
            <p className="text-sm leading-relaxed text-[color:var(--ui-color-muted)]">
              {summary}
            </p>
          </div>
        ) : null}
        {timeline && timeline.length > 0 ? (
          <div className="grid gap-3">
            {timeline.map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-[var(--ui-color-surface-lowest)] px-4 py-3 text-sm text-[color:var(--ui-color-muted)]"
              >
                <span className="font-semibold text-[color:var(--ui-color-foreground)]">
                  {item.label}
                </span>
                {item.detail ? ` · ${item.detail}` : ""}
              </div>
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-3">
          {primaryAction ? <ActionButton {...primaryAction} /> : null}
          {secondaryAction ? (
            <ActionButton
              {...secondaryAction}
              variant={secondaryAction.variant ?? "secondary"}
            />
          ) : null}
        </div>
      </GlassCard>
    );
  }

  const lineItems = metrics?.slice(0, 4) ?? [];

  return (
    <section
      className={cn("mx-auto w-full max-w-5xl px-6 pb-24 pt-8", className)}
    >
      {workflowStep ? (
        <BookCreationWorkflowStepper
          currentStep={workflowStep}
          className="mb-16"
        />
      ) : null}
      <section className="mb-12">
        {eyebrow ? (
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mb-2 text-4xl font-extrabold tracking-[-0.02em] text-[color:var(--ui-color-foreground)]">
          {title}
        </h1>
        <p className="leading-relaxed text-[color:var(--ui-color-muted)]">
          {description ??
            "결제 전 마지막으로 제작 사양과 배송 정보를 확인해주세요."}
        </p>
      </section>
      <div className="grid items-start gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-8 lg:col-span-2">
          <GlassCard>
            <div className="flex flex-col gap-8 md:flex-row">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-[var(--ui-color-surface-muted)] shadow-sm md:w-48">
                <ReferenceImage
                  src={referenceImages.checkout}
                  alt="Book cover summary"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent" />
              </div>
              <div className="flex-1">
                <div className="mb-4 flex items-center justify-between">
                  <StatusPill
                    tone={status === "confirmed" ? "success" : "default"}
                  >
                    {status}
                  </StatusPill>
                  {secondaryAction?.href ? (
                    <Link
                      href={secondaryAction.href}
                      className="inline-flex items-center gap-1 text-sm font-medium text-[color:var(--ui-color-primary)]"
                    >
                      <Pencil className="size-4" />
                      {secondaryAction.label}
                    </Link>
                  ) : null}
                </div>
                <h2 className="mb-6 text-2xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
                  {summary ?? "우리의 찬란했던 여름 이야기"}
                </h2>
                <div className="grid grid-cols-2 gap-y-4 text-sm">
                  {lineItems.length > 0
                    ? lineItems.map((item) => (
                      <div key={item.label}>
                        <p className="mb-1 text-[color:var(--ui-color-muted)]">
                          {item.label}
                        </p>
                        <p className="font-bold text-[color:var(--ui-color-foreground)]">
                          {item.value}
                        </p>
                      </div>
                    ))
                    : [
                      { label: "총 페이지 수", value: "184 페이지" },
                      { label: "종이 재질", value: "미색 모조 100g" },
                      { label: "커버 옵션", value: "하드커버 (무광 가공)" },
                      { label: "대화 범위", value: "2023.06 - 2023.08" },
                    ].map((item) => (
                      <div key={item.label}>
                        <p className="mb-1 text-[color:var(--ui-color-muted)]">
                          {item.label}
                        </p>
                        <p className="font-bold text-[color:var(--ui-color-foreground)]">
                          {item.value}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="mb-6 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-bold text-[color:var(--ui-color-foreground)]">
                <Truck className="size-5 text-[color:var(--ui-color-primary)]" />
                배송지 정보
              </h3>
              <button className="text-sm font-medium text-[color:var(--ui-color-muted)] underline">
                주소지 변경
              </button>
            </div>
            <div className="flex flex-col gap-4">
              {[
                ["받는 사람", "김철수"],
                ["연락처", "010-1234-5678"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex border-b border-[rgba(193,198,215,0.1)] pb-4"
                >
                  <span className="w-24 text-sm text-[color:var(--ui-color-muted)]">
                    {label}
                  </span>
                  <span className="font-bold text-[color:var(--ui-color-foreground)]">
                    {value}
                  </span>
                </div>
              ))}
              <div className="flex">
                <span className="w-24 text-sm text-[color:var(--ui-color-muted)]">
                  주소
                </span>
                <div>
                  <p className="mb-1 font-bold text-[color:var(--ui-color-foreground)]">
                    06236
                  </p>
                  <p className="font-bold text-[color:var(--ui-color-foreground)]">
                    서울특별시 강남구 테헤란로 123
                  </p>
                  <p className="mt-1 text-sm text-[color:var(--ui-color-muted)]">
                    카카오 빌딩 7층
                  </p>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
        <aside className="flex flex-col gap-6 lg:sticky lg:top-32">
          <GlassCard className="bg-white shadow-[0_12px_40px_-12px_rgba(0,0,0,0.08)]">
            <h3 className="mb-6 text-lg font-bold text-[color:var(--ui-color-foreground)]">
              최종 결제 금액
            </h3>
            <div className="mb-8 flex flex-col gap-4">
              {(timeline && timeline.length > 0
                ? timeline.slice(0, 3).map((item) => ({
                  label: item.label,
                  value: item.detail ?? item.tone ?? "-",
                }))
                : [
                  { label: "상품 금액", value: "48,000원" },
                  { label: "커버 옵션 추가", value: "+ 5,000원" },
                  { label: "배송비", value: "3,000원" },
                ]
              ).map((item) => (
                <div key={item.label} className="flex justify-between text-sm">
                  <span className="text-[color:var(--ui-color-muted)]">
                    {item.label}
                  </span>
                  <span className="font-medium text-[color:var(--ui-color-foreground)]">
                    {item.value}
                  </span>
                </div>
              ))}
              <div className="flex items-end justify-between border-t border-[rgba(193,198,215,0.2)] pt-4">
                <span className="font-bold text-[color:var(--ui-color-foreground)]">
                  총 결제 금액
                </span>
                <span className="text-3xl font-extrabold tracking-tighter text-[color:var(--ui-color-primary)]">
                  53,000원
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <label className="flex items-start gap-3 text-xs leading-relaxed text-[color:var(--ui-color-muted)]">
                <Checkbox />
                주문 내용 및 개인정보 제공에 동의하며 결제를 진행합니다.
              </label>
              {primaryAction ? (
                <ActionButton
                  {...primaryAction}
                  className="w-full rounded-xl py-5 text-lg font-extrabold hover:-translate-y-1"
                />
              ) : null}
            </div>
          </GlassCard>
          <GlassCard className="p-6 text-center">
            <p className="text-xs leading-relaxed text-[color:var(--ui-color-muted)]">
              <Info className="mr-1 inline size-4 align-middle" />
              {nextStep ?? "제작 완료 후 배송까지 평균 3-5일이 소요됩니다."}
            </p>
          </GlassCard>
        </aside>
      </div>
    </section>
  );
}

export function AccountDashboard({
  eyebrow,
  title,
  description,
  profile,
  stats,
  draftItems,
  orderItems,
  primaryAction,
  secondaryAction,
  className,
}: AccountDashboardProps) {
  const totalBooks = draftItems?.length ?? 0;
  const totalOrders = orderItems?.length ?? 0;
  const statEntries =
    stats && stats.length > 0
      ? stats.slice(0, 2)
      : [
        { label: "Total Books", value: `${totalBooks}권` },
        { label: "Recent Orders", value: `${totalOrders}건` },
      ];

  return (
    <section
      className={cn(
        "mx-auto flex w-full max-w-[1200px] flex-col gap-10 px-8 py-12",
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-2xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
          {title}
        </h2>
        {description ? (
          <p className="text-sm leading-7 text-[color:var(--ui-color-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      <SurfaceCard className="flex flex-col items-center justify-between gap-8 p-8 md:flex-row">
        <div className="flex items-center gap-6">
          <div className="flex size-20 items-center justify-center rounded-full bg-[rgba(0,88,188,0.05)] text-[color:var(--ui-color-primary)]">
            <CircleUserRound className="size-10" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
              {profile?.email ?? profile?.name ?? "curator_user@example.com"}
            </h1>
            <p className="mt-1 font-medium text-[color:var(--ui-color-muted)]">
              {profile?.status ?? "Luminous Curator 프리미엄 멤버"}
            </p>
          </div>
        </div>
        <div className="flex gap-12 text-center md:text-right">
          {statEntries.map((stat, index) => (
            <div key={stat.label} className="flex items-center gap-12">
              {index > 0 ? (
                <div className="hidden h-12 w-px bg-[rgba(193,198,215,0.3)] md:block" />
              ) : null}
              <div>
                <p className="text-sm font-medium uppercase tracking-wider text-[color:var(--ui-color-muted)]">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-bold text-[color:var(--ui-color-primary)]">
                  {stat.value}
                </p>
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>
      <div className="flex items-center gap-4 overflow-x-auto pb-2">
        <button className="rounded-full bg-[color:var(--ui-color-primary)] px-8 py-3 font-semibold text-white shadow-lg shadow-[rgba(0,88,188,0.2)] transition-all duration-200 hover:-translate-y-0.5">
          내 회고록 (Books)
        </button>
        <button className="rounded-full bg-[var(--ui-color-surface-lowest)] px-8 py-3 font-semibold text-[color:var(--ui-color-muted)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--ui-color-surface-muted)] hover:text-[color:var(--ui-color-foreground)]">
          주문 내역 (Orders)
        </button>
      </div>
      {draftItems && draftItems.length > 0 ? (
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {draftItems.map((draft, index) => (
            <DraftCard
              key={draft.id}
              title={draft.title}
              status={draft.status}
              updatedAt={draft.updatedAt}
              primaryAction={{
                label: draft.status === "ready" ? "다시 보기" : "이어서 편집",
                href: draft.href,
              }}
              coverLabel={draft.title}
              className={
                index === 2
                  ? "border-2 border-dashed border-[rgba(193,198,215,0.5)] shadow-none"
                  : ""
              }
            />
          ))}
          {primaryAction ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[rgba(193,198,215,0.5)] bg-[rgba(243,244,245,0.8)] p-8 text-center transition-all duration-300 hover:bg-[rgba(225,227,228,0.3)]">
              <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-white text-[color:var(--ui-color-primary)] shadow-sm">
                <Plus className="size-8" />
              </div>
              <h3 className="text-lg font-bold text-[color:var(--ui-color-foreground)]">
                {primaryAction.label}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--ui-color-muted)]">
                카톡 대화 파일을 업로드하여 아름다운 책으로 만드세요
              </p>
              <div className="mt-6">
                <ActionButton {...primaryAction} />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
      {orderItems && orderItems.length > 0 ? (
        <div className="mt-14 flex flex-col gap-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
              최근 주문 내역
            </h2>
            {secondaryAction?.href ? (
              <Link
                href={secondaryAction.href}
                className="text-sm font-semibold text-[color:var(--ui-color-primary)] hover:underline"
              >
                {secondaryAction.label}
              </Link>
            ) : null}
          </div>
          <SurfaceCard className="overflow-hidden border border-[rgba(193,198,215,0.1)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-[rgba(193,198,215,0.1)] bg-[rgba(243,244,245,0.5)]">
                  <tr>
                    {["주문 번호", "상품명", "상태", "작업"].map((label) => (
                      <th
                        key={label}
                        className="px-6 py-4 text-sm font-bold text-[color:var(--ui-color-muted)]"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(193,198,215,0.1)]">
                  {orderItems.map((order) => (
                    <tr
                      key={order.orderNumber}
                      className="transition-colors hover:bg-[rgba(248,249,250,0.6)]"
                    >
                      <td className="px-6 py-5 text-sm font-medium text-[color:var(--ui-color-foreground)]">
                        {order.orderNumber}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-1">
                          <p className="text-sm font-bold text-[color:var(--ui-color-foreground)]">
                            {order.title}
                          </p>
                          {order.rawStatusDisplay ? (
                            <p className="text-xs text-[color:var(--ui-color-muted)]">
                              {order.rawStatusDisplay}
                              {order.rawStatusCode
                                ? ` (${order.rawStatusCode})`
                                : ""}
                            </p>
                          ) : null}
                          {order.nextStep ? (
                            <p className="text-sm text-[color:var(--ui-color-muted)]">
                              {order.nextStep}
                            </p>
                          ) : null}
                          {(order.canCancel || order.canPatchShipping) ? (
                            <p className="text-xs text-[color:var(--ui-color-muted)]">
                              {[
                                order.canCancel ? "주문 취소 가능" : null,
                                order.canPatchShipping
                                  ? "배송지 수정 가능"
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          ) : null}
                          {order.trackingNumber ? (
                            <p className="text-xs text-[color:var(--ui-color-muted)]">
                              송장번호 {order.trackingNumber}
                            </p>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <StatusPill
                          tone={
                            order.status === "shipped" ||
                              order.status === "delivered"
                              ? "success"
                              : order.status === "cancelled" ||
                                order.status === "error"
                                ? "warning"
                                : "default"
                          }
                        >
                          {order.status}
                        </StatusPill>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          {order.actions?.map((action) => (
                            <ActionButton
                              key={action.label}
                              {...action}
                              variant={action.variant ?? "secondary"}
                              className={cn(
                                "rounded-lg px-4 py-2 text-xs font-bold",
                                action.className,
                              )}
                            />
                          ))}
                          {order.href ? (
                            <ActionButton
                              label="배송 조회"
                              href={order.href}
                              variant="secondary"
                              className="rounded-lg px-4 py-2 text-xs font-bold"
                            />
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </div>
      ) : null}
    </section>
  );
}
