import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DraftCard } from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/DraftCard",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <DraftCard
        eyebrow="책 만드는 중"
        title="가족 여행 - 제주도 기록"
        summary="jeju-trip.csv · 메시지 1,284개 · 대표 사진 포함 · 안쪽 페이지 준비 중"
        status="draft"
        updatedAt="2026.04.08 14:20"
        coverLabel="Family trip book"
        metrics={[
          { label: "현재 단계", value: "안쪽 페이지 만드는 중" },
          { label: "진행률", value: "72%" },
        ]}
        primaryAction={{ label: "진행 상태 보기", href: "/drafts/job_demo" }}
        secondaryAction={{ label: "새 책 만들기", href: "/upload", variant: "secondary" }}
      />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
