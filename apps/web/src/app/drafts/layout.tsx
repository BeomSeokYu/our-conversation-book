import type { ReactNode } from "react";
import { DraftLayoutShell } from "./_components/draft-layout-shell";

export default function DraftsLayout({ children }: { children: ReactNode }) {
  return <DraftLayoutShell>{children}</DraftLayoutShell>;
}
