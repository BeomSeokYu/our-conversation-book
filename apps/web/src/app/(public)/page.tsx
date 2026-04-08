import Link from "next/link";
import Image from "next/image";
import {
  BookOpenText,
  CircleUserRound,
  FileText,
  MessageCircleMore,
  ShoppingBag,
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  HeroSection,
} from "@our-conversation-book/ui";

export const dynamic = "force-dynamic";

const processItems = [
  {
    title: "대화를 고르고",
    body: "카카오톡 대화 파일과 사진을 올리면 AI를 통해 날짜별로 대화 내용을 요약해요",
    icon: MessageCircleMore,
  },
  {
    title: "책을 만들고",
    body: "표지와 안쪽 페이지가 규칙에 맞게 차례대로 준비되고, 페이지 별 내용을 확인하고, 책을 만들어요",
    icon: BookOpenText,
  },
  {
    title: "내 것으로 만들고",
    body: "책 만들기가 끝나면, 주문 할 수 있어요",
    icon: ShoppingBag,
  },
];

const exportGuideItems = [
  {
    step: "STEP 01",
    title: "대화방 메뉴 열기",
    body: "책으로 남기고 싶은 카카오톡 대화방에서 우측 상단 메뉴를 엽니다.",
    icon: CircleUserRound,
  },
  {
    step: "STEP 02",
    title: "대화 내용 내보내기",
    body: "설정으로 이동한 뒤 대화 내용 내보내기 메뉴를 선택합니다.",
    icon: MessageCircleMore,
  },
  {
    step: "STEP 03",
    title: "텍스트 파일 준비",
    body: "텍스트만 보내기를 선택해 TXT 또는 CSV 파일을 준비하면 바로 업로드할 수 있습니다.",
    icon: FileText,
  },
];

export default async function Home() {
  return (
    <>
      <section className="relative overflow-hidden px-4 pb-6 pt-6 md:px-6 md:pb-8 md:pt-8">
        <div className="absolute inset-x-0 top-0 h-[32rem]" />
        <div className="mx-auto max-w-[1280px]">
          <HeroSection
            eyebrow="카카오톡 대화책"
            title={
              <>
                우리의 대화를 소중한{" "}
                <span className="inline-block bg-gradient-to-r from-[color:var(--ui-color-primary)] to-[color:var(--ui-color-primary-container)] bg-clip-text text-transparent">
                  한 권의 책
                </span>
                으로
              </>
            }
            description="카카오톡 대화를 내보내기 해서 AI를 통해 요약된 한 권의 책으로 정리해 보세요. 우리의 추억이 새롭게 피어납니다."
            primaryAction={{ label: "책 만들기", href: "/upload" }}
            secondaryAction={{
              label: "주문 조회",
              href: "/orders/lookup",
              variant: "secondary",
            }}
            highlights={["우리의 대화", "소중한 추억"]}
            className="px-0 pb-20 pt-12"
            visual={
              <div className="relative h-[420px] w-full overflow-hidden rounded-[2rem] bg-[rgba(8,18,34,0.96)] shadow-[0_32px_80px_-24px_rgba(0,18,44,0.34)]">
                <Image
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsqbBv2mTsvfzvGexYkshTfOdvuLBGVVhiPo9oH-pruUU1_deDqtNdlVKAoVzuOWTbIUAD_V-p45f72Gxpo5EIM_Fb4vtfUTSyi8JmW1m04bTytl7xRrOuVP-IMrm-ww3y3aCxZpB5cvyXcyki17E0F3GFhLLwGgRjNp6DuNslPAIWKc85OYJtHiGb92LbofVbFjB-G4f7RGMVEh3-hv5wF8i5_xH9TblP9qV_kw72WhK2954NYfU2j8RO7mn07-lCMkFZbYst0w"
                  alt="책상 위에 놓인 샘플북"
                  fill
                  sizes="(max-width: 768px) 100vw, 640px"
                  className="object-cover opacity-92"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[rgba(7,13,24,0.26)] to-transparent" />
              </div>
            }
          />
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-4 py-10 md:gap-10 md:px-8 md:py-14">
        <div className="space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            Process
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
            책은 이렇게 이어집니다
          </h2>
          <p className="mx-auto max-w-2xl text-sm leading-7 text-[color:var(--ui-color-muted)]">
            대시보드처럼 복잡하게 보이기보다, 한눈에 흐름이 읽히는 조용한 서비스
            화면을 목표로 정리했습니다.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {processItems.map((item) => (
            <Card
              key={item.title}
              className="border-0 bg-[rgba(255,255,255,0.74)] shadow-[0_20px_60px_-36px_rgba(0,18,44,0.2)]"
            >
              <CardContent className="space-y-3 p-5 md:p-8">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[rgba(0,88,188,0.08)] text-[color:var(--ui-color-primary)]">
                    <item.icon className="size-5" />
                  </div>
                  <h3 className="text-xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
                    {item.title}
                  </h3>
                </div>
                <p className="text-sm leading-7 text-[color:var(--ui-color-muted)]">
                  {item.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-4 py-4 md:gap-10 md:px-8 md:py-6">
        <div className="space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
            Kakao export
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
            카카오톡 대화는 이렇게 준비합니다
          </h2>
          <p className="mx-auto max-w-2xl text-sm leading-7 text-[color:var(--ui-color-muted)]">
            업로드 전에 대화 파일만 준비하면 바로 책 만들기를 시작할 수 있습니다.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {exportGuideItems.map((item) => (
            <Card
              key={item.title}
              className="border border-[rgba(193,198,215,0.18)] bg-[rgba(248,250,252,0.92)] shadow-[0_18px_44px_-30px_rgba(0,18,44,0.18)]"
            >
              <CardContent className="space-y-4 p-5 md:p-7">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[rgba(0,88,188,0.08)] text-[color:var(--ui-color-primary)]">
                    <item.icon className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--ui-color-primary)]">
                      {item.step}
                    </p>
                    <h3 className="text-lg font-bold tracking-tight text-[color:var(--ui-color-foreground)]">
                      {item.title}
                    </h3>
                  </div>
                </div>
                <p className="text-sm leading-7 text-[color:var(--ui-color-muted)]">
                  {item.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="px-4 pb-20 pt-6 md:px-6 md:pb-24 md:pt-8">
        <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[1.6rem] bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] px-5 py-12 text-center text-white shadow-[0_24px_80px_-24px_rgba(0,88,188,0.34)] md:rounded-[2rem] md:px-8 md:py-16">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/72">
            Start now
          </p>
          <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.04em] md:text-4xl">
            지금 당신의 대화를 기록하세요
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/80">
            바로 카카오톡 대화 내용을 준비하고 책 만들기로 이어가보세요.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button
              asChild
              variant="secondary"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[color:var(--ui-color-primary)] hover:bg-white/92"
            >
              <Link href="/upload">책 만들기</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
