"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppLayoutShell } from "../../_components/app-layout-shell";

function getPublicConfig(pathname: string) {
  const inCreationFlow =
    pathname === "/upload" ||
    pathname === "/page-review" ||
    pathname.startsWith("/drafts") ||
    pathname === "/order/preflight";

  if (pathname === "/") {
    return {
      links: [
        { label: "책 만들기", href: "/upload" },
        { label: "주문 조회", href: "/orders/lookup" },
      ],
    };
  }

  if (inCreationFlow) {
    return {
      links: [
        { label: "책 만들기", href: "/upload", active: true },
        { label: "주문 조회", href: "/orders/lookup" },
      ],
    };
  }

  return {
    links: [
      { label: "책 만들기", href: "/upload" },
      { label: "주문 조회", href: "/orders/lookup", active: true },
    ],
  };
}

export function PublicLayoutShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const config = getPublicConfig(pathname);

  return <AppLayoutShell {...config}>{children}</AppLayoutShell>;
}
