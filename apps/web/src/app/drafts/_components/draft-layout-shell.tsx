"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppLayoutShell } from "../../_components/app-layout-shell";

function getDraftConfig(pathname: string) {
  void pathname;

  return {
    links: [
      { label: "책 만들기", href: "/upload", active: true },
      { label: "주문 조회", href: "/orders/lookup" },
    ],
  };
}

export function DraftLayoutShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const config = getDraftConfig(pathname);

  return <AppLayoutShell {...config}>{children}</AppLayoutShell>;
}
