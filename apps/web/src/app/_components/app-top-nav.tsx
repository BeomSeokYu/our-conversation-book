"use client";

import Link from "next/link";
import {
  Button,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  cn,
  uiBrand,
} from "@our-conversation-book/ui";
import { AppBrandMark } from "./app-brand-mark";
import { HeaderAccountEntry } from "./header-account-entry";

type NavLink = {
  label: string;
  href: string;
  active?: boolean;
};

type AppTopNavProps = {
  links: NavLink[];
  className?: string;
};

export function AppTopNav({
  links,
  className,
}: AppTopNavProps) {
  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 w-full border-b border-[rgba(193,198,215,0.18)] bg-[rgba(255,255,255,0.86)] backdrop-blur-xl",
        className,
      )}
    >
      <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between gap-4 px-4 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-6 md:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 text-[color:var(--ui-color-foreground)] transition-opacity hover:opacity-75 md:justify-self-start"
        >
          <AppBrandMark className="size-10" />
          <span className="truncate text-lg font-extrabold tracking-[-0.03em]">
            {uiBrand.displayName}
          </span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex md:justify-self-center">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold tracking-tight transition-all duration-200",
                link.active
                  ? "bg-[rgba(0,88,188,0.08)] text-[color:var(--ui-color-foreground)] shadow-[inset_0_0_0_1px_rgba(0,88,188,0.08)]"
                  : "text-[color:var(--ui-color-muted)] hover:bg-[rgba(0,88,188,0.04)] hover:text-[color:var(--ui-color-foreground)]",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 md:justify-self-end md:gap-3">
          <HeaderAccountEntry />
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                className="size-11 rounded-full p-0 text-[color:var(--ui-color-foreground)] shadow-none md:hidden"
                aria-label="전체 메뉴"
              >
                <span aria-hidden className="flex flex-col gap-1">
                  <span className="block h-px w-4 bg-current" />
                  <span className="block h-px w-4 bg-current" />
                  <span className="block h-px w-4 bg-current" />
                </span>
                <span className="sr-only">전체 메뉴</span>
              </Button>
            </SheetTrigger>
            <SheetContent className="px-5 pb-6 pt-6">
              <SheetHeader className="gap-3">
                <div className="inline-flex w-fit rounded-full border border-[rgba(193,198,215,0.22)] bg-[rgba(244,248,255,0.84)] px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[color:var(--ui-color-primary)]">
                  서비스 메뉴
                </div>
                <SheetTitle className="text-2xl tracking-tight">
                  <span className="flex items-center gap-3">
                    <AppBrandMark className="size-11" />
                    <span>{uiBrand.displayName}</span>
                  </span>
                </SheetTitle>
              </SheetHeader>
              <div className="mt-5">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[color:var(--ui-color-muted)]">
                  메뉴
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  {links.map((link) => (
                    <Button
                      key={link.href}
                      asChild
                      variant={link.active ? "default" : "secondary"}
                      className="justify-between rounded-[1rem] px-4 py-3"
                    >
                      <Link href={link.href}>
                        <span>{link.label}</span>
                        <span className="text-xs font-medium opacity-80">열기</span>
                      </Link>
                    </Button>
                  ))}
                </div>
              </div>
              <div className="mt-8 border-t border-[rgba(193,198,215,0.22)] pt-6">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[color:var(--ui-color-muted)]">
                  계정
                </p>
                <div className="mt-3">
                  <HeaderAccountEntry mobile />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
