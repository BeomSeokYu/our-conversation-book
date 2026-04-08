"use client";

import type { ReactNode } from "react";
import {
  uiClassNames,
} from "@our-conversation-book/ui";
import { AppFooter } from "./app-footer";
import { AppTopNav } from "./app-top-nav";

type ShellLink = {
  label: string;
  href: string;
  active?: boolean;
};

type AppLayoutShellProps = {
  children: ReactNode;
  links: ShellLink[];
  mainClassName?: string;
};

export function AppLayoutShell({
  children,
  links,
  mainClassName = "mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 md:px-6 md:py-10",
}: AppLayoutShellProps) {
  return (
    <div className={`${uiClassNames.root} ${uiClassNames.gridGround} flex min-h-screen flex-col`}>
      <AppTopNav links={links} />
      <div aria-hidden className="h-20 shrink-0" />
      <main className={mainClassName}>{children}</main>
      <AppFooter />
    </div>
  );
}
