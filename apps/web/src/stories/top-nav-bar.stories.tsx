import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TopNavBar } from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/TopNavBar",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas fullWidth>
      <TopNavBar
        brand="카카오톡 대화 회고록"
        links={[
          { label: "홈", href: "/" },
          { label: "책 만들기", href: "/upload" },
          { label: "주문 확인", href: "/orders/lookup" },
          { label: "로그인", href: "/account/login", active: true },
        ]}
        action={{ label: "주문 단계로 이동", href: "/order/preflight" }}
      />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
