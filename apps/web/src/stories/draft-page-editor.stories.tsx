import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DraftPageEditor } from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/DraftPageEditor",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <DraftPageEditor
        eyebrow="Book preview"
        title="표지와 안쪽 페이지 미리보기"
        description="SweetBook 책 만들기 화면에서 어떤 내용이 들어가는지 설명형으로 보여줍니다."
        pageTitle="사진, 날짜, 제목, 일기 본문이 한 화면에 모이는 내지"
        dateLabel="일기장B A4 content example"
        body="대표 장면 내지는 큰 사진 1장과 날짜, 제목, 본문을 함께 배치하는 `내지a_cover` 흐름입니다. 갤러리와 긴 본문 내지를 섞어 주문 전 확인 전에 최소 페이지를 맞춥니다."
        photoLabel="일기장B A4 책 만들기 예시"
        notes={[
          "표지와 안쪽 페이지는 templateUid와 입력 항목을 기준으로 설명합니다.",
          "실제 책 만들기 화면에서는 cover/photos/contents/finalization 순서를 함께 확인합니다.",
        ]}
        primaryAction={{
          label: "책 상태 보기",
          href: "/drafts",
        }}
        secondaryAction={{
          label: "주문 전 확인",
          href: "/order/preflight",
          variant: "secondary",
        }}
      />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
