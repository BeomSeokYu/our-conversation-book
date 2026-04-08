import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";

test.setTimeout(120_000);

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:4000";

function resolveApiUrl(pathname: string) {
  return new URL(pathname, apiBaseUrl).toString();
}

function buildConversation(days: number) {
  const lines = [
    "민아 님과 카카오톡 대화",
    "저장한 날짜 : 2026-04-06 21:40:12",
    "",
  ];

  for (let index = 0; index < days; index += 1) {
    const day = 10 + index;

    lines.push(`--------------- 2025년 3월 ${day}일 금요일 ---------------`);
    lines.push(`[민아] [오후 6:02] ${day}일 장면도 책에 남겨둘래.`);
    lines.push(`[도윤] [오후 6:03] 좋아. 오늘 사진도 같이 넣자.`);
    lines.push("[민아] [오후 6:04] 사진");
    lines.push(`[도윤] [오후 6:05] 오늘 기억은 ${index + 1}번째 장면이야.`);
    lines.push("[민아] [오후 6:06] 다음 계절에도 다시 읽고 싶다.");
    lines.push("");
  }

  return lines.join("\n");
}

async function waitForJobReady(request: APIRequestContext, jobId: string) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const response = await request.get(
      resolveApiUrl(`/api/book-creation-jobs/${jobId}`),
    );

    if (response.ok()) {
      const body = (await response.json()) as {
        status: string;
        result?: { canOrder?: boolean };
      };

      if (body.status === "ready" && body.result?.canOrder) {
        return;
      }
    }

    await delay(1_000);
  }

  throw new Error(`Job ${jobId} did not become order-ready in time.`);
}

async function waitForApiReady(request: APIRequestContext) {
  for (let attempt = 1; attempt <= 40; attempt += 1) {
    try {
      const response = await request.get(resolveApiUrl("/api/health"));

      if (response.ok()) {
        return;
      }
    } catch {
      // The dev server can expose port 3000 before the API is ready on 4000.
    }

    await delay(1_000);
  }

  throw new Error("API did not become ready for Playwright smoke checks.");
}

test("guest book creation, order preflight, and member revisit work end to end", async ({
  page,
  request,
}) => {
  await waitForApiReady(request);

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /대화를 소중한 .*한 권의 책.*으로/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "주문 조회" }).first(),
  ).toBeVisible();

  await page.goto("/upload");
  await expect(
    page.getByRole("heading", {
      name: "책 만들기를 시작합니다",
    }),
  ).toBeVisible();

  const textInput = page.locator('input[type="file"]').nth(0);
  const photoInput = page.locator('input[type="file"]').nth(1);

  await textInput.setInputFiles({
    name: "chat.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(buildConversation(20)),
  });
  await photoInput.setInputFiles({
    name: "cover.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO6r6q0AAAAASUVORK5CYII=",
      "base64",
    ),
  });

  await expect(
    page.getByRole("button", { name: "페이지 확인" }).first(),
  ).toBeVisible();
  const reviewButton = page.getByRole("button", { name: "페이지 확인" }).first();
  await expect(reviewButton).toBeEnabled();
  await reviewButton.click();
  await expect(page).toHaveURL(/\/page-review/, { timeout: 20_000 });
  const startButton = page.getByRole("button", { name: "대화책 생성 시작" });
  await expect(startButton).toBeVisible({ timeout: 20_000 });
  await expect(startButton).toBeEnabled();
  await startButton.click();
  await expect(page).toHaveURL(/\/drafts\/job_/, { timeout: 20_000 });

  const uploadedJobId = page.url().split("/").pop();

  if (!uploadedJobId) {
    throw new Error("Job id was not present in the drafts detail URL.");
  }
  const orderReadyJobResponse = await request.post(
    resolveApiUrl("/api/book-creation-jobs"),
    {
      data: {
        fileName: "integrated-order-ready.txt",
        content: buildConversation(60),
      },
    },
  );
  const orderReadyJob = (await orderReadyJobResponse.json()) as { jobId: string };
  await waitForJobReady(request, orderReadyJob.jobId);
  await page.goto(`/order/preflight?job=${orderReadyJob.jobId}`);
  await expect(
    page.getByRole("heading", { name: /주문 전 확인|주문 내용 확인/ }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("비회원은 이 화면에서 배송지와 예상 금액까지 확인할 수 있습니다."),
  ).toBeVisible();
  await page.getByLabel("받는 사람").fill("민아");
  await page.getByLabel("연락처").fill("010-5555-1234");
  await page.getByLabel("우편번호").fill("06236");
  await page.getByLabel("기본 주소").fill("서울특별시 강남구 테헤란로 123");
  await page.getByLabel("상세 주소").fill("7층");
  await page.getByLabel("배송 메모").fill("문 앞에 놓아 주세요.");
  await expect(
    page.getByRole("link", { name: "로그인 후 주문 요청하기" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "로그인 후 주문 요청하기" }).click();
  await expect(page).toHaveURL(/\/account\/login\?next=/);
  await page.getByRole("button", { name: "데모 계정으로 로그인" }).click();
  await expect(page).toHaveURL(
    new RegExp(`/order/preflight\\?job=${orderReadyJob.jobId}`),
  );
  await expect(
    page.getByRole("button", { name: "주문 요청 접수" }),
  ).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "주문 요청 접수" }).click();
  await expect(page.getByText("주문 완료")).toBeVisible();
  await expect(page.getByText("주문번호")).toBeVisible();

  await page.goto("/orders/lookup");
  await expect(page).toHaveURL(/\/orders\/lookup$/);
  await expect(page.getByRole("heading", { name: "주문 확인" })).toBeVisible();
  await expect(
    page.getByText("로그인한 계정의 주문 요청 상태와 다음 안내를 한 곳에서 확인할 수 있습니다."),
  ).toBeVisible();
});
