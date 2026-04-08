import { expect, test } from "@playwright/test";

test("signup page creates an account and returns the user to the login screen", async ({
  page,
}) => {
  const uniqueEmail = `signup-${Date.now()}@example.com`;

  await page.goto("/account/login");
  await page.locator("header").first().getByRole("link", { name: "회원가입" }).click();
  await page.waitForURL("**/account/signup");
  await expect(page.getByRole("heading", { name: "회원가입" })).toBeVisible();
  await page.getByLabel("닉네임").fill("새 독자");
  await page.getByLabel("이메일 주소").fill(uniqueEmail);
  await page.getByLabel("비밀번호", { exact: true }).fill("welcome123");
  await page.getByLabel("비밀번호 확인").fill("welcome123");
  await page.getByRole("button", { name: "회원가입" }).click();

  await page.waitForURL("**/account/login?registered=1");
  await expect(
    page.getByText(
      "회원가입이 완료되었습니다. 이제 로그인해 내 서재와 주문 내역을 확인해 보세요.",
    ),
  ).toBeVisible();
});
