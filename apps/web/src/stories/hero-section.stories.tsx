import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { HeroSection } from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/HeroSection",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <HeroSection
        eyebrow="AI 기반 스마트 채팅 복원 서비스"
        title={
          <>
            카카오톡 대화를 소중한 <br />
            <span>한 권의 책</span>으로
          </>
        }
        description="txt 파일과 사진만으로 완성되는 우리만의 대화 회고록. 잊혀져 가던 소중한 순간들을 영원히 간직하세요."
        primaryAction={{ label: "지금 시작하기", href: "/upload" }}
        secondaryAction={{ label: "샘플 보기", href: "/orders/lookup", variant: "secondary" }}
        highlights={["Demo-first workspace", "Shared UI bootstrap", "API and web ready"]}
      />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
