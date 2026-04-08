import { expect, test } from "@playwright/test";

test("base spacing utilities remain active on runtime surfaces", async ({
  page,
}) => {
  await page.goto("/");

  const heroActionPadding = await page
    .getByRole("link", { name: "공개 데모 보기" })
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
        paddingTop: style.paddingTop,
        paddingBottom: style.paddingBottom,
      };
    });

  expect(heroActionPadding.paddingLeft).not.toBe("0px");
  expect(heroActionPadding.paddingRight).not.toBe("0px");
  expect(heroActionPadding.paddingTop).not.toBe("0px");
  expect(heroActionPadding.paddingBottom).not.toBe("0px");

  const eyebrowPadding = await page
    .locator("main span.inline-flex")
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        paddingInline: style.getPropertyValue("padding-inline"),
        paddingBlock: style.getPropertyValue("padding-block"),
      };
    });

  expect(eyebrowPadding.paddingInline).not.toBe("0px");
  expect(eyebrowPadding.paddingBlock).not.toBe("0px");

  await page.goto("/orders/lookup");

  const inputPadding = await page
    .getByLabel("이메일 주소")
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
      };
    });

  expect(inputPadding.paddingLeft).not.toBe("0px");
  expect(inputPadding.paddingRight).not.toBe("0px");
});
