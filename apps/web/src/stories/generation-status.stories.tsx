import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { GenerationStatus } from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/GenerationStatus",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <GenerationStatus
        workflowStep={2}
        eyebrow="책 만들기"
        title={
          <>
            대화와 사진으로 <span>책</span>을 만드는 중
          </>
        }
        description="업로드한 내용을 바탕으로 표지와 안쪽 페이지를 순서대로 준비하고 있습니다."
        status="processing"
        progress={68}
        summary="chat.csv · 메시지 2,410개 · 페이지 구성 14개를 정리했습니다."
        metrics={[
          { label: "메시지", value: "2,410개" },
          { label: "페이지 구성", value: "14개" },
        ]}
        steps={[
          { label: "대화 읽기 완료", tone: "success" },
          { label: "페이지 구성 정리 중", tone: "success" },
          { label: "책 만들기 진행 중", tone: "muted" },
        ]}
      />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
