import { expect, test } from "@playwright/test";

test("guest book setup refresh keeps edited fields and updates untouched recommendations", async ({
  page,
}) => {
  const originalDateRange = "2026.03.01 -\n2026.04.07";
  const editedCoverTitle = "우리의 봄 기록 - 사용자 수정";

  await page.goto("/drafts/guest-draft-001");

  const coverTitleInput = page.getByLabel("표지 제목");
  const dateRangeInput = page.getByLabel("날짜 범위");
  const diaryCoverTemplate = page.getByRole("radio", {
    name: /대표 장면 내지/,
  });
  const diaryGalleryTemplate = page.getByRole("radio", { name: /갤러리 내지/ });

  await expect(page.getByText("책 만들기 연결 확인")).toBeVisible();
  await expect(coverTitleInput).toHaveValue("우리의 봄 기록");
  await expect(dateRangeInput).toHaveValue(originalDateRange);
  await expect(diaryCoverTemplate).toBeChecked();
  await expect(page.getByText("2 / 5개 항목 조정")).toBeVisible();

  await coverTitleInput.fill(editedCoverTitle);
  await expect(coverTitleInput).toHaveValue(editedCoverTitle);
  await expect(page.getByText("3 / 5개 항목 조정")).toBeVisible();

  await page.getByRole("button", { name: "추천 다시 반영" }).click();

  await expect(coverTitleInput).toHaveValue(editedCoverTitle);
  await expect(dateRangeInput).toHaveValue(originalDateRange);
  await expect(
    page.getByText(
      "방금 추천을 다시 반영했습니다. 직접 고른 항목은 그대로 두고 나머지 추천만 새로 불러왔습니다.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText("유지한 항목: 표지 제목, 날짜 범위, 주문 전 확인 메모"),
  ).toBeVisible();
  await expect(
    page.getByText("새로 반영한 항목: 대표 사진, 안쪽 페이지 구성"),
  ).toBeVisible();
  await expect(diaryCoverTemplate).not.toBeChecked();
  await expect(diaryGalleryTemplate).toBeChecked();
});
