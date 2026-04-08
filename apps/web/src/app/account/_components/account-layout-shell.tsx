import type { ReactNode } from "react";
import { AppLayoutShell } from "../../_components/app-layout-shell";

export function AccountLayoutShell({ children }: { children: ReactNode }) {
  return (
    <AppLayoutShell
      links={[
        { label: "책 만들기", href: "/upload" },
        { label: "주문 조회", href: "/orders/lookup" },
      ]}
    >
      {children}
    </AppLayoutShell>
  );
}
