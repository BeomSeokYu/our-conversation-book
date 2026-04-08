import type { LatestUploadSelection } from "./assembly-upload-storage";
import type {
  DraftContentTemplate,
  DraftDetail,
} from "./draft-review-api";

export function formatSuggestedTemplateLabel(
  value: LatestUploadSelection["suggestedContentTemplate"],
) {
  switch (value) {
    case "diary-cover-photo":
      return "대표 장면 중심";
    case "diary-gallery":
      return "사진 갤러리 중심";
    case "diary-long-text":
      return "긴 대화 본문 중심";
    default:
      return "대화를 분석하면 자동 추천됩니다.";
  }
}

export function buildUploadTemplateOptions() {
  return [
    {
      value: "diary-cover-photo" as const,
      label: "대표 장면 내지",
      description:
        "큰 사진 1장과 날짜, 제목, 본문을 함께 넣는 `내지a_cover` 흐름입니다.",
      templateUid: "58edh76I0rYa",
      parameterPreview: "photo1, date, title, diaryText",
    },
    {
      value: "diary-gallery" as const,
      label: "갤러리 내지",
      description:
        "장면 사진 여러 장을 콜라주처럼 배치하는 `내지_gallery` 흐름입니다.",
      templateUid: "bclIBHO30JTf",
      parameterPreview: "date, collagePhotos[]",
    },
    {
      value: "diary-long-text" as const,
      label: "긴 본문 내지",
      description:
        "사진 없이 날짜, 제목, 긴 본문을 크게 읽히게 하는 `내지b` 흐름입니다.",
      templateUid: "2NnpiJDM5Dar",
      parameterPreview: "date, title, diaryText",
    },
  ];
}

export function buildBookCreationPreviewFromSelection(
  selection: LatestUploadSelection,
) {
  return {
    parsed: {
      format: selection.parsedFormat ?? "txt",
      participantNames: selection.participantNames,
      messageCount: selection.messageCount,
      kindCounts: {
        text: Math.max(
          selection.messageCount - selection.photoCount,
          0,
        ),
        photo: selection.photoCount,
        file: 0,
      },
      dateRange: {
        start:
          selection.contentPlan[0]?.episodeDate ??
          (selection.suggestedDateRange?.split("-")[0]?.trim().replace(/\./g, "-") ??
            null),
        end:
          selection.contentPlan[selection.contentPlan.length - 1]?.episodeDate ??
          null,
      },
      episodes: selection.contentPlan.map((item) => ({
        episodeDate: item.episodeDate,
        messageCount: 0,
        photoMessageCount:
          item.suggestedContentTemplate === "diary-gallery" ? 2 : 0,
        estimatedPageCount: item.estimatedPageCount,
      })),
    },
    assemblyDraft: {
      suggestedCoverTitle:
        selection.suggestedCoverTitle ?? selection.txtFileName ?? "업로드 미리보기",
      suggestedDateRange: selection.suggestedDateRange,
      suggestedHeroPhotoLabel: selection.suggestedHeroPhotoLabel ?? "대표 사진",
      suggestedContentTemplate:
        selection.suggestedContentTemplate ?? "diary-long-text",
      suggestedContentDate: selection.suggestedContentDate,
      suggestedContentTitle:
        selection.suggestedContentTitle ??
        selection.suggestedCoverTitle ??
        selection.txtFileName ??
        "업로드 미리보기",
      suggestedContentBody: selection.suggestedContentBody ?? "",
      suggestedFinalizationNote:
        selection.suggestedFinalizationNote ??
        "페이지 확인 단계에서 정리한 내용을 기준으로 책 생성을 시작합니다.",
      txtPreview: selection.txtPreview,
      episodesPreview: selection.episodesPreview.map((episode) => ({
        episodeDate: episode.episodeDate,
        title: episode.title,
        body: episode.body,
        messageCount: episode.messageCount,
        photoMessageCount: 0,
        estimatedPageCount: episode.estimatedPageCount,
      })),
      contentPlan: selection.contentPlan,
      pagePlan: selection.pagePlan,
    },
  };
}

export function buildUploadPreviewDraft(
  selection: LatestUploadSelection,
): DraftDetail {
  const templateOptions = buildUploadTemplateOptions();
  const contentTemplate =
    (
      selection.photoAssets.length > 0
        ? (selection.suggestedContentTemplate ?? "diary-long-text")
        : "diary-long-text"
    ) satisfies DraftContentTemplate;
  const previewPhotoSrc =
    selection.photoAssets[0]
      ? `data:${selection.photoAssets[0].mimeType};base64,${selection.photoAssets[0].bytesBase64}`
      : "https://placehold.co/1200x900/png?text=our+conversation+book";
  const pageCount =
    selection.validation?.estimatedPageCount ??
    selection.pagePlan.reduce(
      (total, page) => total + page.estimatedPageCount,
      0,
    );
  const formattedUpdatedAt = new Date(selection.selectedAt).toLocaleString(
    "ko-KR",
    {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    },
  );

  return {
    id: `upload-preview-${selection.selectedAt}`,
    owner: "guest",
    title: selection.suggestedCoverTitle ?? selection.txtFileName ?? "업로드 미리보기",
    summary:
      "업로드 직후 생성한 pagePlan 기준으로 페이지별 내용을 점검하고 선택 페이지를 편집하는 미리보기입니다.",
    status: selection.validation?.canStartBookCreation ? "ready" : "draft",
    updatedAt: formattedUpdatedAt,
    pageCount,
    episodeCount: selection.episodesPreview.length,
    href: "/page-review",
    coverLabel: selection.suggestedCoverTitle ?? "upload preview",
    contentTemplateLabel: formatSuggestedTemplateLabel(
      selection.suggestedContentTemplate,
    ),
    photo: {
      src: previewPhotoSrc,
      alt: selection.suggestedHeroPhotoLabel ?? "업로드한 대표 사진",
      label: selection.suggestedHeroPhotoLabel ?? "대표 사진",
      caption:
        selection.primaryPhotoName ??
        "대표 사진이 없으면 기본 커버 스타일로 페이지 미리보기를 구성합니다.",
    },
    cover: {
      title: selection.suggestedCoverTitle ?? selection.txtFileName ?? "업로드 미리보기",
      dateRange: selection.suggestedDateRange ?? "대화 기간 분석 중",
      spinePreview:
        selection.suggestedCoverTitle ?? selection.txtFileName ?? "업로드 미리보기",
      frontPhotoParameter: "frontPhoto",
      backPhotoParameter: "backPhoto",
    },
    contentTemplate: {
      value: contentTemplate,
      options: templateOptions,
    },
    finalization: {
      value: Boolean(selection.validation?.canStartBookCreation),
      description:
        selection.validation?.message ??
        "예상 페이지 수와 최소 페이지 규칙을 기준으로 책 만들기 가능 여부를 보여줍니다.",
      note:
        selection.suggestedFinalizationNote ??
        "페이지별 미리보기 편집은 현재 업로드 미리보기 단계에서만 반영됩니다.",
      nextCheck:
        selection.validation?.canStartBookCreation
          ? "책 만들기를 시작하면 서버에서 cover/photos/contents/finalization 순서로 실제 조립을 진행합니다."
          : "최소 페이지 수를 만족하도록 대화를 더 업로드해야 합니다.",
    },
    sweetBook: {
      theme: selection.product?.theme === "일기장B" ? "일기장B" : "일기장B",
      bookSpecUid: selection.product?.bookSpecUid ?? "PHOTOBOOK_A4_SC",
      bookSpecName: selection.product?.bookSpecName ?? "A4 소프트커버 포토북",
      coverTemplateUid: "4QNiQs0CmBNZ",
      dividerTemplateUid: "6Kl8dkYEWUe5",
      publishTemplateUid: "f9Z3RYjgfGed",
      pageMin: selection.product?.minimumPageCount ?? 24,
      pageRule: `${selection.product?.minimumPageCount ?? 24}페이지 이상`,
      currentPageCount: pageCount,
      uploadedPhotos: selection.photoNames.map((photoName, index) => ({
        id: `upload-photo-${index + 1}`,
        label: photoName,
        role: index === 0 ? "대표 사진" : "보조 사진",
        orientation: "mixed",
      })),
      workflow: [
        "1. 카카오 대화 파싱",
        "2. scene/pagePlan 생성",
        "3. cover/photos/contents 조립",
        "4. finalization",
        "5. 주문 전 확인",
      ],
    },
    userEdited: {
      coverTitle: false,
      dateRange: false,
      heroPhoto: false,
      contentTemplate: false,
      finalization: false,
    },
  };
}
