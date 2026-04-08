import { expect, test } from "@playwright/test";

const routes = ["/", "/upload", "/account/login", "/drafts"];

test("shared layout shells render one header and one footer across representative routes", async ({
  page,
}) => {
  for (const route of routes) {
    await page.goto(route);

    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "우리의 대화책" }).first()).toBeVisible();
  }
});
