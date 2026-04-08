import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppLayoutShell } from "../app/_components/app-layout-shell";

const meta = {
  title: "Blocks/AccountLayoutShell",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <AppLayoutShell
      links={[
        { label: "책 만들기", href: "/upload" },
        { label: "주문 조회", href: "/orders/lookup", active: true },
      ]}
    >
      <section className="rounded-[2rem] bg-white/72 p-10 shadow-[0_20px_80px_-36px_rgba(0,18,44,0.18)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
          Account layout
        </p>
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
          로그인 이후 account layout
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[color:var(--ui-color-muted)]">
          로그인 이후 주문 확인과 계정 진입이 같은 account entry를 기준으로 이어지는 구조를 검토합니다.
        </p>
      </section>
    </AppLayoutShell>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
