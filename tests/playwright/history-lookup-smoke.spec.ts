import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:4000";

function resolveApiUrl(pathname: string) {
  return new URL(pathname, apiBaseUrl).toString();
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

test("member login reaches order lookup with an active session", async ({
  page,
  request,
}) => {
  await waitForApiReady(request);

  await page.goto("/account/login");
  await page.getByLabel("이메일 주소").fill("member@example.com");
  await page.getByLabel("비밀번호").fill("pass1234");
  await page.getByRole("button", { name: "로그인", exact: true }).click();

  await page.goto("/orders/lookup");
  await expect(page).toHaveURL(/\/orders\/lookup$/);
  await expect(page.getByRole("heading", { name: "주문 확인" })).toBeVisible();
  await expect(page.getByText("MEM-ORDER-001")).toHaveCount(0);

});

test("orders lookup redirects unauthenticated visitors to login", async ({
  page,
  request,
}) => {
  await waitForApiReady(request);

  await page.goto("/orders/lookup");
  await expect(page).toHaveURL(/\/account\/login\?next=%2Forders%2Flookup$/);
  await expect(page.getByRole("heading", { name: "로그인" })).toBeVisible();
});
