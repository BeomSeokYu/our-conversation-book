import type { ReactNode } from "react";
import { PublicLayoutShell } from "./_components/public-layout-shell";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <PublicLayoutShell>{children}</PublicLayoutShell>;
}
