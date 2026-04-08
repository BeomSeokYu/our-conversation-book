import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { OrderLookupForm } from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/OrderLookupForm",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <OrderLookupForm
        eyebrow="Guest retrieval"
        title="비회원 주문 조회"
        description="소중한 추억이 담긴 회고록의 배송 상태를 확인하세요."
        primaryAction={{ label: "주문 조회하기", href: "/orders/lookup" }}
        secondaryAction={{ label: "고객센터 바로가기", href: "/", variant: "secondary" }}
      />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
