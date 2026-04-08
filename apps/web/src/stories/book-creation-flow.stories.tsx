import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  BookCreationWorkflowStepper,
  BookSourceSummaryPanel,
  CheckoutReviewPanel,
  GenerationStatus,
  MemberOrderHistoryPanel,
  UploadDropzone,
} from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Flows/BookCreationFlow",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <div className="space-y-10">
        <div className="space-y-8">
          <UploadDropzone
            workflowStep={1}
            eyebrow="Book creation"
          title="카카오톡 내보내기 파일로 책 만들기를 시작합니다"
          description="업로드가 끝나면 제목, 기간, 에피소드, 페이지 계획을 정리하고 SweetBook 조립 흐름으로 넘어갑니다."
          txtLabel="카카오톡 대화 업로드"
          photoLabel="책 만들기에 쓸 사진 업로드"
          txtHint="카카오톡 대화 내보내기 TXT 또는 CSV 파일"
          photoHint="표지와 안쪽 페이지에 반영할 사진을 고릅니다."
          txtSelectionSummary="windows-export-24p.txt · 2024.03.01 - 2024.03.27"
          photoSelectionSummary="3장 선택됨 · cover.png, walk.jpg, note.jpg"
          primaryAction={{ label: "책 만들기 시작", href: "/upload" }}
          secondaryAction={{
            label: "주문 조회",
            href: "/orders/lookup",
            variant: "secondary",
          }}
        />
          <BookSourceSummaryPanel
            title="업로드된 대화에서 정리한 책 정보"
            description="제목, 기간, 참여자, 에피소드 요약을 먼저 만들고 그 결과를 뒤 단계에서 계속 사용합니다."
            bookTitle="비 오는 날의 한남동 산책"
            bookSubtitle="2024.03.01 - 2024.03.27"
            items={[
              { label: "대화 파일", value: "windows-export-24p.txt" },
              {
                label: "참여자",
                value: "민수 · 지연",
                detail: "메시지 2,410개",
              },
              { label: "대표 구성", value: "대표 장면 중심" },
              {
                label: "대표 사진",
                value: "walk.jpg",
                detail: "총 3장 업로드",
              },
            ]}
            episodes={[
              {
                title: "한강공원에서 비 맞으며 걷던 날",
                detail: "2024.03.04 · 메시지 188개 · 예상 4페이지",
              },
              {
                title: "카페 창가에서 오래 이야기한 저녁",
                detail: "2024.03.11 · 메시지 92개 · 예상 2페이지",
              },
            ]}
          />
        </div>

        <GenerationStatus
          workflowStep={2}
          eyebrow="책 만들기"
          title="대화와 사진으로 책을 만드는 중입니다"
          description="업로드한 내용을 바탕으로 표지와 안쪽 페이지를 순서대로 준비하고 있습니다."
          status="processing"
          progress={68}
          phaseLabel="SweetBook 내지 조립 중"
          summary="windows-export-24p.txt · 메시지 2,410개 · 페이지 구성 14개를 정리했습니다."
          metrics={[
            { label: "메시지", value: "2,410개" },
            { label: "페이지 구성", value: "14개" },
            { label: "대표 사진", value: "3장 중 1장 반영" },
          ]}
          steps={[
            { label: "대화 읽기 완료", tone: "success" },
            { label: "페이지 구성 정리 중", tone: "success" },
            { label: "책 만들기 진행 중", tone: "muted" },
          ]}
        />

        <div className="space-y-8">
          <BookCreationWorkflowStepper currentStep={3} />
          <CheckoutReviewPanel
            title="주문 내용 확인"
            description="주문 요청 전 마지막으로 책 사양과 배송 정보를 확인해 주세요."
            bookBadge="PHOTOBOOK_A5_SC"
            bookTitle="비 오는 날의 한남동 산책"
            bookSubtitle="2024.03.01 - 2024.03.27"
            bookDetails={[
              { label: "총 페이지 수", value: "52페이지" },
              { label: "판형", value: "A5 소프트커버" },
              { label: "대화 기간", value: "2024.03.01 - 2024.03.27" },
              { label: "참여자", value: "민수 · 지연" },
              { label: "메시지 수", value: "2,410개" },
              { label: "상태", value: "최종화 완료 · 2026.04.08 18:20" },
            ]}
            editAction={{
              label: "책 상태 보기",
              href: "/drafts",
              variant: "ghost",
            }}
            shipping={{
              recipientName: "김철수",
              recipientPhone: "010-1234-5678",
              postalCode: "06236",
              address1: "서울특별시 강남구 테헤란로 123",
              address2: "카카오 빌딩 7층",
              memo: "문 앞에 놓아 주세요.",
            }}
            amountItems={[
              { label: "상품 금액", value: "48,000원" },
              { label: "패키징 비용", value: "2,000원" },
              { label: "배송비", value: "3,000원" },
            ]}
            totalAmount="53,000원"
            agreementLabel="주문 내용 및 개인정보 제3자 제공에 동의하며 주문 요청을 접수합니다. (필수)"
            agreed
            orderAction={{ label: "주문 요청 접수", href: "/order/preflight" }}
            note="API에서 확인한 주문 금액입니다. 주문 완료 후 배송까지 평균 3-5일이 소요됩니다."
          />
        </div>

        <MemberOrderHistoryPanel
          title="내 주문 내역"
          description="로그인한 계정에서는 최신 주문부터 바로 다시 확인할 수 있습니다."
          supportNote="현재 회원 주문은 비회원 조회코드를 발급하지 않습니다."
          orders={[
            {
              orderUid: "ord_20260408_001",
              orderNumber: "#260408-0012",
              title: "비 오는 날의 한남동 산책",
              placedAt: "2026-04-08T10:21:00.000Z",
              status: "confirmed",
              nextStep: "제작 파일 확인 후 인쇄가 시작됩니다.",
            },
            {
              orderUid: "ord_20260402_002",
              orderNumber: "#260402-0047",
              title: "우리의 찬란했던 여름 이야기",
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
      </div>
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
