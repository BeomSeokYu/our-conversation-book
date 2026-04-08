import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  BookCreationWorkflowStepper,
  CheckoutReviewPanel,
} from "@our-conversation-book/ui";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/CheckoutReviewPanel",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <div className="space-y-8">
        <BookCreationWorkflowStepper currentStep={3} />
        <CheckoutReviewPanel
          title="주문 내용 확인"
          description="주문 요청 전 마지막으로 책 사양과 배송 정보를 확인해 주세요."
          bookBadge="A5 소프트커버"
          bookTitle="우리의 찬란했던 여름 이야기"
          bookSubtitle="2023.06.01 - 2023.08.31"
          bookDetails={[
            { label: "총 페이지 수", value: "184페이지" },
            { label: "판형", value: "PHOTOBOOK_A5_SC" },
            { label: "대화 기간", value: "2023.06 - 2023.08" },
            { label: "참여자", value: "현수 · 민지" },
            { label: "메시지 수", value: "4,812개" },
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
          orderAction={{
            label: "주문 요청 접수",
            href: "/order/preflight",
          }}
          note="API에서 확인한 주문 금액입니다. 주문 완료 후 배송까지 평균 3-5일이 소요됩니다."
        />
      </div>
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
