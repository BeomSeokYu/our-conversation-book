import { expect, test } from "@playwright/test";

test("header shows login and signup actions before login, then account dropdown for a signed-in session", async ({
  page,
}) => {
  await page.goto("/");

  const header = page.locator("header").first();
  const loginButton = header.getByRole("link", { name: "로그인" });
  const signupButton = header.getByRole("link", { name: "회원가입" });

  await expect(loginButton).toBeVisible();
  await expect(signupButton).toBeVisible();
  await expect(header.getByRole("link", { name: "주문 확인" })).toBeVisible();

  const signupColor = await signupButton.evaluate((element) => {
    return window.getComputedStyle(element).color;
  });
  expect(signupColor).toBe("rgb(255, 255, 255)");

  await page.route("**/api/auth/refresh", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        accessToken: "access.token.demo",
        expiresAt: "2026-04-14T00:00:00.000Z",
        customer: {
          id: "member-demo",
          email: "member@example.com",
          nickname: "대화책 고객",
        },
      }),
    });
  });
  await page.route("**/api/auth/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        authenticated: true,
        customer: {
          id: "member-demo",
          email: "member@example.com",
          nickname: "대화책 고객",
        },
        expiresAt: "2026-04-14T00:00:00.000Z",
      }),
    });
  });

  await page.reload();

  const accountButton = page.getByRole("button", { name: /대화책 고객/ });
  await expect(accountButton).toBeVisible();
  await expect(page.locator("header").getByRole("link", { name: "로그인" })).toHaveCount(0);
  await expect(page.locator("header").getByRole("link", { name: "회원가입" })).toHaveCount(0);

  await accountButton.click();
  const headerAfterLogin = page.locator("header").first();
  await expect(headerAfterLogin.getByText("로그인한 계정")).toBeVisible();
  await expect(headerAfterLogin.getByText("member@example.com")).toBeVisible();
  await expect(headerAfterLogin.getByRole("button", { name: /로그아웃/ })).toBeVisible();
  await expect(headerAfterLogin.getByRole("link", { name: "내 서재" })).toHaveCount(0);
  await expect(headerAfterLogin.getByRole("link", { name: "주문 확인" })).toBeVisible();
});

test("mobile header sheet keeps service navigation primary and account actions minimal", async ({
  page,
}) => {
  await page.route("**/api/auth/refresh", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        accessToken: "access.token.demo",
        expiresAt: "2026-04-14T00:00:00.000Z",
        customer: {
          id: "member-demo",
          email: "member@example.com",
          nickname: "대화책 고객",
        },
      }),
    });
  });
  await page.route("**/api/auth/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        authenticated: true,
        customer: {
          id: "member-demo",
          email: "member@example.com",
          nickname: "대화책 고객",
        },
        expiresAt: "2026-04-14T00:00:00.000Z",
      }),
    });
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.getByRole("button", { name: "전체 메뉴" }).click();

  const dialog = page.getByRole("dialog", { name: "우리의 대화책" });
  await expect(dialog.getByRole("link", { name: "책 만들기 열기" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "주문 확인 열기" })).toBeVisible();
  await expect(dialog.getByText("로그인한 계정")).toBeVisible();
  await expect(dialog.getByText("대화책 고객")).toBeVisible();
  await expect(dialog.getByRole("button", { name: /로그아웃/ })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "내 서재" })).toHaveCount(0);
  await expect(dialog.getByRole("link", { name: "주문 확인 열기" })).toBeVisible();
});
