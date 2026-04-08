import { cache } from "react";

export type DraftRouteMockState = "ready" | "empty" | "error";

export type DraftContentTemplate =
  | "diary-cover-photo"
  | "diary-gallery"
  | "diary-long-text";

export type DraftContentTemplateOption = {
  value: DraftContentTemplate;
  label: string;
  description: string;
  templateUid: string;
  parameterPreview: string;
};

export type DraftEditableField =
  | "coverTitle"
  | "dateRange"
  | "heroPhoto"
  | "contentTemplate"
  | "finalization";

export type DraftUserEditedState = Record<DraftEditableField, boolean>;

export type DraftEditorState = {
  coverTitle: string;
  dateRange: string;
  heroPhotoLabel: string;
  contentTemplate: DraftContentTemplate;
  finalizationReady: boolean;
  finalizationNote: string;
  userEdited: DraftUserEditedState;
};

export type DraftRecompositionRequest = {
  draftId: string;
  preserveAssemblyEdits: true;
};

export type DraftRecomposedFields = {
  coverTitle: string;
  dateRange: string;
  heroPhotoLabel: string;
  contentTemplate: DraftContentTemplate;
  finalizationReady: boolean;
  finalizationNote: string;
};

export type DraftSummary = {
  id: string;
  owner: "guest" | "member";
  title: string;
  summary: string;
  status: "draft" | "ready";
  updatedAt: string;
  pageCount: number;
  episodeCount: number;
  href: string;
  coverLabel: string;
  contentTemplateLabel: string;
};

export type DraftDetail = DraftSummary & {
  photo: {
    src: string;
    alt: string;
    label: string;
    caption: string;
  };
  cover: {
    title: string;
    dateRange: string;
    spinePreview: string;
    frontPhotoParameter: string;
    backPhotoParameter: string;
  };
  contentTemplate: {
    value: DraftContentTemplate;
    options: DraftContentTemplateOption[];
  };
  finalization: {
    value: boolean;
    description: string;
    note: string;
    nextCheck: string;
  };
  sweetBook: {
    theme: "일기장B";
    bookSpecUid: string;
    bookSpecName: string;
    coverTemplateUid: string;
    dividerTemplateUid: string;
    publishTemplateUid: string;
    pageMin: number;
    pageRule: string;
    currentPageCount: number;
    uploadedPhotos: Array<{
      id: string;
      label: string;
      role: string;
      orientation: string;
    }>;
    workflow: string[];
  };
  userEdited: DraftUserEditedState;
};

const CONTENT_TEMPLATE_OPTIONS: DraftContentTemplateOption[] = [
  {
    value: "diary-cover-photo",
    label: "대표 장면 내지",
    description:
      "큰 사진 1장과 날짜, 제목, 본문을 함께 넣는 `내지a_cover` 흐름입니다.",
    templateUid: "58edh76I0rYa",
    parameterPreview: "photo1, date, title, diaryText",
  },
  {
    value: "diary-gallery",
    label: "갤러리 내지",
    description:
      "장면 사진 여러 장을 콜라주처럼 배치하는 `내지_gallery` 흐름입니다.",
    templateUid: "bclIBHO30JTf",
    parameterPreview: "date, collagePhotos[]",
  },
  {
    value: "diary-long-text",
    label: "긴 본문 내지",
    description:
      "사진 없이 날짜, 제목, 긴 본문을 크게 읽히게 하는 `내지b` 흐름입니다.",
    templateUid: "2NnpiJDM5Dar",
    parameterPreview: "date, title, diaryText",
  },
];

const draftFixtures: DraftDetail[] = [
  {
    id: "guest-draft-001",
    owner: "guest",
    title: "일기장B A4 책 만들기",
    summary:
      "게스트 업로드 기준으로 `PHOTOBOOK_A4_SC`와 `일기장B` 템플릿을 묶어 표지, 사진, 안쪽 페이지, 주문 전 확인 준비 상태를 살펴보는 예시입니다.",
    status: "draft",
    updatedAt: "2026.04.07 19:40",
    pageCount: 20,
    episodeCount: 8,
    href: "/drafts/guest-draft-001",
    coverLabel: "Diary B A4 book",
    contentTemplateLabel: "대표 장면 내지",
    photo: {
      src: "https://lh3.googleusercontent.com/aida-public/AB6AXuAWFMJbDawhs4Am8Wvb8yrf1FPmvR-9GaCv5jWQxaWf58NGm1mph30nNwtq4mac3iZot1k4-r7D3Rv_30Zjd5rtSMpierWhaGdnjz6Y22EUjQqCb_wYZoWR0jQlB2B8Skda5y4uIAqsboC-VfedO8PkI3n49w7xKXeTlAcv9ojv7y4jlmgxwn4tb0chaPHHx3x3f79FOZU00LxYMNn4Bo_K0JNCEj_yFdHlZqc6Mb0W-RntzpX7Xl9csilq2aEEsjG2x0kjBmo-RQ",
      alt: "대표 장면으로 고른 캠핑 사진",
      label: "모닥불 앞 두 사람",
      caption:
        "표지 `frontPhoto`와 대표 장면 내지 `photo1`에 재사용할 핵심 사진 후보입니다.",
    },
    cover: {
      title: "우리의 봄 기록",
      dateRange: "2026.03.01 -\n2026.04.07",
      spinePreview: "우리의 봄 기록",
      frontPhotoParameter: "frontPhoto",
      backPhotoParameter: "backPhoto",
    },
    contentTemplate: {
      value: "diary-cover-photo",
      options: CONTENT_TEMPLATE_OPTIONS,
    },
    finalization: {
      value: false,
      description:
        "현재 20페이지라 바로 finalization 할 수 없습니다. divider/publish 페이지와 content를 더 쌓아 최소 24페이지를 맞춘 뒤 견적으로 넘어갑니다.",
      note: "현재는 대표 장면 내지 8개와 gallery 2개를 넣었고, divider/publish를 아직 확정하지 않았습니다.",
      nextCheck: "최소 24페이지, 2페이지 단위 증가 규칙 확인",
    },
    sweetBook: {
      theme: "일기장B",
      bookSpecUid: "PHOTOBOOK_A4_SC",
      bookSpecName: "A4 소프트커버 포토북",
      coverTemplateUid: "4QNiQs0CmBNZ",
      dividerTemplateUid: "6Kl8dkYEWUe5",
      publishTemplateUid: "f9Z3RYjgfGed",
      pageMin: 24,
      pageRule: "24~130페이지, 2페이지 단위 증가",
      currentPageCount: 20,
      uploadedPhotos: [
        {
          id: "guest-photo-001",
          label: "모닥불 앞 두 사람",
          role: "표지 frontPhoto / 대표 장면 photo1",
          orientation: "landscape",
        },
        {
          id: "guest-photo-002",
          label: "비 오는 산책길",
          role: "gallery collagePhotos[]",
          orientation: "portrait",
        },
        {
          id: "guest-photo-003",
          label: "카페 창가 메모",
          role: "backPhoto / gallery collagePhotos[]",
          orientation: "portrait",
        },
      ],
      workflow: [
        "1. POST /books with PHOTOBOOK_A4_SC",
        "2. POST /books/{bookUid}/photos",
        "3. POST /books/{bookUid}/cover with 4QNiQs0CmBNZ",
        "4. POST /books/{bookUid}/contents repeated",
        "5. POST /books/{bookUid}/finalization",
        "6. POST /orders/estimate",
      ],
    },
    userEdited: {
      coverTitle: false,
      dateRange: true,
      heroPhoto: false,
      contentTemplate: false,
      finalization: true,
    },
  },
  {
    id: "book-demo-001",
    owner: "member",
    title: "일기장B A5 만들기 완료본",
    summary:
      "회원용 예시는 `PHOTOBOOK_A5_SC` 기준으로 같은 `일기장B` 테마를 더 많은 페이지 수에 맞춰 준비한 상태입니다. 주문 전 확인 직전에 다시 열 수 있습니다.",
    status: "ready",
    updatedAt: "2026.04.07 18:55",
    pageCount: 52,
    episodeCount: 14,
    href: "/drafts/book-demo-001",
    coverLabel: "Diary B A5 ready book",
    contentTemplateLabel: "갤러리 내지",
    photo: {
      src: "https://lh3.googleusercontent.com/aida-public/AB6AXuD3OR719hh_0Pi1kFYGGTo5qp53OuJFcobMOhtxIsMEwCNhUbU_p0ocJJq2eueFSYpu0EYNUDmZ2sVdZjaPsQ8pb54RxtDnTdaEmTorXlXPr7t98QctIunmxYcacDDBWuLL10QjPh_nS3PGW_uhmA_O4lod86LfKy9dhZSKCkSXIIUHjhNnxtrx5EIGiQF-tLP5_L_MF3rlnrlhj614-DK6Zt4srN82TkXHyBxWt-HIJEw5UmbICd2d2ZsmLAc0-dlaWM6l5CZfHw",
      alt: "A5 판형에서 대표 장면으로 쓰는 사진",
      label: "비 오는 창가의 손 편지",
      caption:
        "A5 cover `frontPhoto`와 몇 개의 gallery 내지에서 함께 쓰는 대표 장면입니다.",
    },
    cover: {
      title: "비 오는 날의 페이지",
      dateRange: "2026.01.14 -\n2026.04.01",
      spinePreview: "비 오는 날의 페이지",
      frontPhotoParameter: "frontPhoto",
      backPhotoParameter: "backPhoto",
    },
    contentTemplate: {
      value: "diary-gallery",
      options: [
        {
          value: "diary-cover-photo",
          label: "대표 장면 내지",
          description:
            "A5 `내지a_cover`로 장면 하나와 긴 본문을 함께 넣는 흐름입니다.",
          templateUid: "2qld1DLewXv9",
          parameterPreview: "photo1, date, title, diaryText",
        },
        {
          value: "diary-gallery",
          label: "갤러리 내지",
          description:
            "A5 `내지_gallery`로 사진 여러 장을 촘촘히 배치하는 흐름입니다.",
          templateUid: "79onaaAr56X7",
          parameterPreview: "date, collagePhotos[]",
        },
        {
          value: "diary-long-text",
          label: "긴 본문 내지",
          description:
            "A5 `내지b`로 긴 일기를 텍스트 중심으로 읽히게 하는 흐름입니다.",
          templateUid: "3DGPZzdQwVKE",
          parameterPreview: "date, title, diaryText",
        },
      ],
    },
    finalization: {
      value: true,
      description:
        "현재 52페이지라 A5 최소 페이지(50)를 만족합니다. cover/divider/publish까지 반영된 상태라 견적과 주문으로 바로 이어갈 수 있습니다.",
      note: "publish/divider는 이미 포함했고, 주문 전에는 배송지와 quantity만 다시 확인하면 됩니다.",
      nextCheck: "estimated totalAmount와 paidCreditAmount 확인",
    },
    sweetBook: {
      theme: "일기장B",
      bookSpecUid: "PHOTOBOOK_A5_SC",
      bookSpecName: "A5 소프트커버 포토북",
      coverTemplateUid: "71f3baDvjGkQ",
      dividerTemplateUid: "1Uisr15RNxoS",
      publishTemplateUid: "54gFTMRPNze9",
      pageMin: 50,
      pageRule: "50~200페이지, 2페이지 단위 증가",
      currentPageCount: 52,
      uploadedPhotos: [
        {
          id: "member-photo-001",
          label: "비 오는 창가의 손 편지",
          role: "frontPhoto / gallery collagePhotos[]",
          orientation: "portrait",
        },
        {
          id: "member-photo-002",
          label: "젖은 골목의 간판",
          role: "gallery collagePhotos[]",
          orientation: "portrait",
        },
        {
          id: "member-photo-003",
          label: "식탁 위 노트",
          role: "backPhoto / diary photo1",
          orientation: "landscape",
        },
      ],
      workflow: [
        "1. POST /books with PHOTOBOOK_A5_SC",
        "2. POST /books/{bookUid}/photos",
        "3. POST /books/{bookUid}/cover with 71f3baDvjGkQ",
        "4. POST /books/{bookUid}/contents repeated to 52p",
        "5. POST /books/{bookUid}/finalization complete",
        "6. POST /orders/estimate and POST /orders",
      ],
    },
    userEdited: {
      coverTitle: true,
      dateRange: false,
      heroPhoto: true,
      contentTemplate: false,
      finalization: false,
    },
  },
];

const draftRecompositionFixtures: Record<string, DraftRecomposedFields> = {
  "guest-draft-001": {
    coverTitle: "모닥불과 봄밤의 기록",
    dateRange: "2026.03.03 -\n2026.04.07",
    heroPhotoLabel: "새벽 안개 속 모닥불",
    contentTemplate: "diary-gallery",
    finalizationReady: true,
    finalizationNote:
      "divider/publish를 포함하면 24페이지를 맞출 수 있어 finalization 후보로 전환했습니다.",
  },
  "book-demo-001": {
    coverTitle: "비 오는 여행의 한 권",
    dateRange: "2026.01.14 -\n2026.04.04",
    heroPhotoLabel: "젖은 창가 편지",
    contentTemplate: "diary-long-text",
    finalizationReady: true,
    finalizationNote:
      "긴 본문 내지를 조금 늘리면 A5 52페이지 흐름이 더 자연스럽게 정리됩니다.",
  },
};

function allowDraftRouteDebugState() {
  return process.env.NODE_ENV !== "production";
}

export function resolveDraftRouteMockState(
  value: string | string[] | undefined,
): DraftRouteMockState {
  const normalized = Array.isArray(value) ? value[0] : value;

  if (
    allowDraftRouteDebugState() &&
    (normalized === "empty" || normalized === "error")
  ) {
    return normalized;
  }

  return "ready";
}

export function buildDraftRecompositionRequest(
  draftId: string,
): DraftRecompositionRequest {
  return {
    draftId,
    preserveAssemblyEdits: true,
  };
}

export function getDraftRecompositionSuggestion(
  draftId: string,
): DraftRecomposedFields | null {
  return draftRecompositionFixtures[draftId] ?? null;
}

export const getDraftSummaries = cache(
  async (state: DraftRouteMockState = "ready"): Promise<DraftSummary[]> => {
    if (state === "error") {
      throw new Error("draft 목록 mock fetch failed");
    }

    if (state === "empty") {
      return [];
    }

    return draftFixtures.map((draft) => ({
      id: draft.id,
      owner: draft.owner,
      title: draft.title,
      summary: draft.summary,
      status: draft.status,
      updatedAt: draft.updatedAt,
      pageCount: draft.pageCount,
      episodeCount: draft.episodeCount,
      href: draft.href,
      coverLabel: draft.coverLabel,
      contentTemplateLabel:
        draft.contentTemplate.options.find(
          (option) => option.value === draft.contentTemplate.value,
        )?.label ?? "대표 장면 내지",
    }));
  },
);

export const getDraftById = cache(
  async (
    draftId: string,
    state: DraftRouteMockState = "ready",
  ): Promise<DraftDetail | null> => {
    if (state === "error") {
      throw new Error(`draft detail mock fetch failed: ${draftId}`);
    }

    if (state === "empty") {
      return null;
    }

    return draftFixtures.find((draft) => draft.id === draftId) ?? null;
  },
);
