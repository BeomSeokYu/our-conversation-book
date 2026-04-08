import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MemberOrderHistoryPanel } from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/MemberOrderHistoryPanel",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <MemberOrderHistoryPanel
        title="내 주문 내역"
        description="로그인한 계정의 주문을 최신 주문 접수 순으로 다시 확인하는 화면입니다."
        supportNote="현재 회원 주문은 비회원 조회코드를 발급하지 않습니다."
        orders={[
          {
            orderUid: "ord_20260408_001",
            orderNumber: "#260408-0012",
            title: "우리들의 2023년 여름 이야기",
            placedAt: "2026-04-08T10:21:00.000Z",
            status: "confirmed",
            nextStep: "제작 파일 확인 후 인쇄가 시작됩니다.",
          },
          {
            orderUid: "ord_20260402_002",
            orderNumber: "#260402-0047",
            title: "비 오는 날의 한남동 산책",
            placedAt: "2026-04-02T06:10:00.000Z",
            status: "shipped",
            nextStep: "택배 이동 중입니다.",
          },
        ]}
        primaryAction={{ label: "새 책 만들기", href: "/upload" }}
        secondaryAction={{
          label: "주문 확인",
          href: "/orders/lookup",
          variant: "secondary",
        }}
      />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
