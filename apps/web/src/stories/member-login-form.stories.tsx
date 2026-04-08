import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MemberLoginForm } from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/MemberLoginForm",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <MemberLoginForm
        eyebrow="Account"
        title="회원 로그인"
        description="로그인하면 주문 확인과 주문 요청을 같은 계정에서 이어서 진행할 수 있습니다."
        primaryAction={{ label: "로그인", href: "/orders/lookup" }}
        secondaryAction={{ label: "비밀번호 찾기", href: "/orders/lookup", variant: "secondary" }}
        supportLinks={[
          {
            label: "회원가입",
            href: "/account/signup",
            description: "계정을 만들어 주문 확인과 주문 요청을 함께 관리합니다.",
          },
        ]}
      />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
