import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StoryCanvas } from "./story-canvas";
import {
  BookSourceSummaryPanel,
  UploadDropzone,
} from "@our-conversation-book/ui";

const meta = {
  title: "Blocks/UploadDropzone",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <UploadDropzone
        workflowStep={1}
        eyebrow="Book creation"
        title="카카오톡 내보내기 파일로 책 만들기를 시작합니다"
        description="업로드가 끝나면 제목, 기간, 에피소드, 페이지 계획을 먼저 정리하고 SweetBook 흐름에 맞춰 책 조립을 시작합니다."
        txtLabel="카카오톡 대화 업로드"
        photoLabel="책 만들기에 쓸 사진 업로드"
        txtHint="카카오톡 대화 내보내기 TXT 또는 CSV 파일"
        photoHint="표지와 안쪽 페이지에 반영할 사진을 고릅니다."
        txtSelectionSummary="windows-export-24p.txt · 2024년 3월 1일 - 2024년 3월 27일"
        photoSelectionSummary="3장 선택됨 · camp.jpg, night-sky.png, memo.jpg"
        preActionContent={
          <BookSourceSummaryPanel
            title="업로드된 대화에서 정리한 책 정보"
            description="카카오톡 내보내기 파일에서 바로 책 제목, 기간, 참여자, 페이지 계획을 뽑아냅니다."
            bookTitle="비 오는 날의 한남동 산책"
            bookSubtitle="2024.03.01 - 2024.03.27"
            items={[
              {
                label: "대화 파일",
                value: "windows-export-24p.txt",
                detail: "Windows CSV 내보내기 형식",
              },
              {
                label: "참여자",
                value: "민수 · 지연",
                detail: "메시지 2,410개",
              },
              {
                label: "대표 구성",
                value: "대표 장면 중심",
                detail: "페이지 계획 12개 블록",
              },
              {
                label: "대표 사진",
                value: "camp.jpg",
                detail: "총 3장 업로드",
              },
            ]}
            episodes={[
              {
                title: "한강공원에서 비 맞으며 걷던 날",
                detail: "2024.03.04 · 메시지 188개 · 예상 4페이지",
              },
              {
                title: "동네 카페에서 오래 머문 저녁",
                detail: "2024.03.11 · 메시지 92개 · 예상 2페이지",
              },
            ]}
            note="이 요약은 업로드 직후 미리보기이며, 실제 책 생성 단계에서 book spec과 템플릿 규칙에 맞춰 다시 검증됩니다."
          />
        }
        primaryAction={{
          label: "책 만들기 시작",
          href: "/upload",
        }}
        secondaryAction={{
          label: "주문 조회",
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
