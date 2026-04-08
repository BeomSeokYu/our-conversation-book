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
    lines.push(`[민아] [오후 6:02] ${day}일 대화도 책에 넣고 싶어.`);
    lines.push(`[도윤] [오후 6:03] 좋아. 오늘 장면도 같이 남기자.`);
    lines.push("[민아] [오후 6:04] 사진");
    lines.push(`[도윤] [오후 6:05] 오늘 기억은 ${index + 1}번째 장면이야.`);
    lines.push("[민아] [오후 6:06] 다음 페이지에 이어서 적어둘게.");
    lines.push("");
  }

  return lines.join("\n");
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

test("service home and creation entry render in the expected order", async ({
  page,
  request,
}) => {
  await waitForApiReady(request);

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /대화를 소중한 .*한 권의 책.*으로/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "책 만들기" }).first(),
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
});

test("upload accepts a dragged kakao conversation file", async ({
  page,
  request,
}) => {
  await waitForApiReady(request);

  await page.goto("/upload");

  const dataTransfer = await page.evaluateHandle((content) => {
    const nextDataTransfer = new DataTransfer();
    nextDataTransfer.items.add(
      new File([content], "drag-chat.txt", { type: "text/plain" }),
    );

    return nextDataTransfer;
  }, buildConversation(20));

  await page
    .locator("label", { hasText: "카카오톡 대화 업로드" })
    .dispatchEvent("drop", { dataTransfer });

  await expect(page.getByText("drag-chat.txt")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "페이지 확인" }).first(),
  ).toBeEnabled();
});

test("upload starts a background book creation job", async ({
  page,
  request,
}) => {
  await waitForApiReady(request);

  await page.goto("/upload");
  const textInput = page.locator('input[type="file"]').nth(0);
  const photoInput = page.locator('input[type="file"]').nth(1);

  await textInput.setInputFiles({
    name: "chat.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      [
        "민아 님과 카카오톡 대화",
        "저장한 날짜 : 2026-04-06 21:40:12",
        "",
        "--------------- 2025년 3월 14일 금요일 ---------------",
        "[민아] [오후 6:02] 내일 카페 먼저 갈까?",
        "[도윤] [오후 6:02] 좋아. 창가 자리 있으면 거기 앉자.",
        "[민아] [오후 6:03] 사진",
        "--------------- 2025년 3월 15일 토요일 ---------------",
        "[도윤] [오전 9:11] 오늘 날씨 좋아서 사진 많이 남길 수 있겠다.",
        "[민아] [오전 9:12] 대화도 같이 남기면 더 우리답겠지.",
      ].join("\n"),
    ),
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
    page.getByRole("heading", {
      name: "책 만들기를 시작합니다",
    }),
  ).toBeVisible();

  const reviewButton = page.getByRole("button", { name: "페이지 확인" }).first();
  await expect(reviewButton).toBeEnabled();
  await reviewButton.click();

  await expect(page).toHaveURL(/\/page-review/, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { name: "페이지 구성을 먼저 확인합니다" }),
  ).toBeVisible();

  const createBookButton = page.getByRole("button", { name: "대화책 생성 시작" });
  await expect(createBookButton).toBeEnabled();
  await createBookButton.click();

  await expect(page).toHaveURL(
    /\/drafts\/job_/,
    { timeout: 20_000 },
  );
  await expect(
    page.getByRole("heading", {
      name: /책을 만드는 중입니다|주문 전 확인|주문 전 확인으로 이동하는 중입니다|아직 주문 전 확인으로 넘어갈 수 없습니다/,
    }),
  ).toBeVisible();
});

test("guest flow screens keep the book creation and lookup boundary clear", async ({
  page,
  request,
}) => {
  await waitForApiReady(request);

  await page.goto("/upload");
  await expect(
    page.getByText(
      "표지와 안쪽 페이지에 반영할 사진을 함께 고릅니다.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "페이지 확인" }).first(),
  ).toBeVisible();

  const jobResponse = await request.post(resolveApiUrl("/api/book-creation-jobs"), {
    data: {
      fileName: "windows-export.txt",
      content: buildConversation(20),
    },
  });
  const jobBody = (await jobResponse.json()) as { jobId: string };
  await waitForJobReady(request, jobBody.jobId);

  await page.goto(`/order/preflight?job=${jobBody.jobId}`);
  await expect(
    page.getByRole("heading", { name: "주문 내용 확인" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "배송지 정보" })).toBeVisible();
  await expect(page.getByLabel("받는 사람")).toBeVisible();
  await page.getByLabel("받는 사람").fill("민아");
  await page.getByLabel("연락처").fill("010-5555-1234");
  await page.getByLabel("우편번호").fill("06236");
  await page.getByLabel("기본 주소").fill("서울특별시 강남구 테헤란로 123");
  await expect(
    page.getByRole("button", { name: "예상 금액 확인" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "예상 금액 확인" }).click();
  await expect(page.getByRole("heading", { name: "예상 금액" })).toBeVisible();
});
