import { expect, test } from "@playwright/test";

test("개발 환경 시작 화면이 렌더링된다", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "대화책 evaluator 시작 화면" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "지금 확인할 수 있는 환경 상태" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "지금 확정한 고객 접근 모델" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "홈" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "비회원 주문 조회" }),
  ).toBeVisible();
  await expect(page.getByText("Health endpoint").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "이 홈에서 바로 이어서 점검할 경로" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "공개 데모 보기" }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("DB가 연결되지 않아도 fixture 기반 공개 데모와 화면 점검은 계속 확인할 수 있습니다."),
  ).toBeVisible();
});
