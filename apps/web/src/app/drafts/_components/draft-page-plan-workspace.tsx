/* eslint-disable @next/next/no-img-element */

"use client";

import { Badge, Button, Input, Textarea, cn } from "@our-conversation-book/ui";
import { startTransition, useMemo, useState } from "react";
import type {
  DraftContentTemplate,
  DraftContentTemplateOption,
  DraftDetail,
} from "../../../lib/draft-review-api";
import type { LatestUploadSelection } from "../../../lib/assembly-upload-storage";

type WorkspacePageKind = "divider" | "content" | "publish";
type WorkspacePageTemplate = DraftContentTemplate | "divider" | "publish";
type WorkspaceFieldSource = "ai" | "auto" | "user";

type WorkspacePhoto = {
  name?: string;
  src: string;
  alt: string;
  label: string;
};

type WorkspacePage = {
  id: string;
  kind: WorkspacePageKind;
  template: WorkspacePageTemplate;
  pageNumber: number;
  pageLabel: string;
  chapterLabel: string;
  title: string;
  dateLabel: string;
  body: string;
  heroImage: WorkspacePhoto | null;
  galleryImages: WorkspacePhoto[];
  author: string;
  hashtags: string;
  publisher: string;
  estimatedPageCount: number;
  hidden: boolean;
  notes: string[];
  originalBody: string;
  fieldSources: {
    title: WorkspaceFieldSource;
    date: WorkspaceFieldSource;
    body: WorkspaceFieldSource;
    image: WorkspaceFieldSource;
    template: WorkspaceFieldSource;
  };
};

export type WorkspacePagePlanOverrideItem =
  | {
      kind: "divider";
      chapterNum: string;
      seasonTitle: string;
      year: string;
    }
  | {
      kind: "publish";
      title: string;
      publishDate: string;
      author: string;
      hashtags: string;
      publisher: string;
    }
  | {
      kind: "content";
      suggestedContentTemplate:
        | "diary-cover-photo"
        | "diary-gallery"
        | "diary-long-text";
      contentDate: string;
      contentTitle: string;
      contentBody: string;
      assignedPhotoNames?: string[];
    };

type DraftPagePlanWorkspaceProps = {
  draft: DraftDetail;
  uploadSelection: LatestUploadSelection | null;
};

const STORAGE_PREFIX = "draftPagePlanWorkspace";
const GALLERY_PAGE_SIZE = 4;

function storageKey(draftId: string) {
  return `${STORAGE_PREFIX}:${draftId}`;
}

function buildDefaultPhoto(draft: DraftDetail): WorkspacePhoto {
  return {
    name: undefined,
    src: draft.photo.src,
    alt: draft.photo.alt,
    label: draft.photo.label,
  };
}

function buildUploadPhotos(
  uploadSelection: LatestUploadSelection | null,
  draft: DraftDetail,
) {
  if (uploadSelection?.photoAssets.length) {
    return uploadSelection.photoAssets.map((photo, index) => ({
      name: photo.name,
      src: `data:${photo.mimeType};base64,${photo.bytesBase64}`,
      alt: photo.name,
      label:
        index === 0
          ? uploadSelection.suggestedHeroPhotoLabel ?? photo.name
          : photo.name,
    }));
  }

  return [buildDefaultPhoto(draft)];
}

function formatTemplateLabel(
  template: DraftContentTemplate,
  contentTemplateOptions: DraftContentTemplateOption[],
) {
  return (
    contentTemplateOptions.find((option) => option.value === template)?.label ??
    template
  );
}

function sourceTone(source: WorkspaceFieldSource) {
  if (source === "ai") {
    return "success";
  }

  return source === "user" ? "outline" : "secondary";
}

function sourceLabel(source: WorkspaceFieldSource) {
  if (source === "ai") {
    return "AI 생성";
  }

  return source === "user" ? "사용자 수정" : "자동 추천";
}

function isDraftContentTemplate(
  template: WorkspacePageTemplate,
): template is DraftContentTemplate {
  return (
    template === "diary-cover-photo" ||
    template === "diary-gallery" ||
    template === "diary-long-text"
  );
}

function buildFallbackPages(input: {
  draft: DraftDetail;
  photos: WorkspacePhoto[];
}): WorkspacePage[] {
  const [coverPhoto] = input.photos;
  const [startDate = input.draft.cover.dateRange] = input.draft.cover.dateRange
    .split(/\s*-\s*|\n/)
    .filter(Boolean);

  return [
    {
      id: `${input.draft.id}-divider-1`,
      kind: "divider",
      template: "divider",
      pageNumber: 1,
      pageLabel: "P1",
      chapterLabel: "03월",
      title: "3월의 대화",
      dateLabel: "2026",
      body: "월별 흐름을 여는 구간 페이지입니다.",
      heroImage: null,
      galleryImages: [],
      author: "",
      hashtags: "",
      publisher: "",
      estimatedPageCount: 1,
      hidden: false,
      notes: ["divider 페이지는 월 단위로만 들어갑니다."],
      originalBody: "월별 흐름을 여는 구간 페이지입니다.",
      fieldSources: {
        title: "auto",
        date: "auto",
        body: "auto",
        image: "auto",
        template: "auto",
      },
    },
    {
      id: `${input.draft.id}-content-1`,
      kind: "content",
      template: "diary-long-text",
      pageNumber: 2,
      pageLabel: "P2",
      chapterLabel: "EPISODE 01",
      title: input.draft.cover.title,
      dateLabel: startDate,
      body:
        input.draft.finalization.note ||
        "대표 장면과 대화 요약을 바탕으로 첫 번째 본문 페이지를 구성합니다.",
      heroImage: null,
      galleryImages: [],
      author: "",
      hashtags: "",
      publisher: "",
      estimatedPageCount: 1,
      hidden: false,
      notes: ["사진이 없으면 긴 본문 내지로 우선 구성합니다."],
      originalBody:
        input.draft.finalization.note ||
        "대표 장면과 대화 요약을 바탕으로 첫 번째 본문 페이지를 구성합니다.",
      fieldSources: {
        title: "auto",
        date: "auto",
        body: "auto",
        image: "auto",
        template: "auto",
      },
    },
    {
      id: `${input.draft.id}-content-2`,
      kind: "content",
      template: "diary-cover-photo",
      pageNumber: 3,
      pageLabel: "P3",
      chapterLabel: "EPISODE 02",
      title: `${input.draft.cover.title} 다음 장면`,
      dateLabel: startDate,
      body: input.draft.photo.caption,
      heroImage: coverPhoto,
      galleryImages: [],
      author: "",
      hashtags: "",
      publisher: "",
      estimatedPageCount: 2,
      hidden: false,
      notes: ["대표 장면 내지는 사진 하단에 본문이 이어집니다."],
      originalBody: input.draft.photo.caption,
      fieldSources: {
        title: "auto",
        date: "auto",
        body: "auto",
        image: "auto",
        template: "auto",
      },
    },
  ];
}

function buildPagesFromUploadSelection(input: {
  draft: DraftDetail;
  uploadSelection: LatestUploadSelection;
  photos: WorkspacePhoto[];
}) {
  const pages: WorkspacePage[] = [];
  const plannerSource: WorkspaceFieldSource =
    input.uploadSelection.plannerImplementation === "live" ? "ai" : "auto";
  let pageNumber = 1;
  let contentIndex = 0;
  let dividerIndex = 0;
  let photoCursor = 0;

  const nextPageLabel = (startPage: number, estimatedPageCount: number) => {
    if (estimatedPageCount <= 1) {
      return `P${startPage}`;
    }

    return `P${startPage}-${startPage + estimatedPageCount - 1}`;
  };

  const takePhotos = (count: number) => {
    const nextPhotos = input.photos.slice(photoCursor, photoCursor + count);

    photoCursor += nextPhotos.length;
    return nextPhotos;
  };

  input.uploadSelection.pagePlan.forEach((item) => {
    const pageLabel = nextPageLabel(pageNumber, item.estimatedPageCount);

    if (item.kind === "divider") {
      dividerIndex += 1;
      pages.push({
        id: `${input.draft.id}-divider-${pageNumber}`,
        kind: "divider",
        template: "divider",
        pageNumber,
        pageLabel,
        chapterLabel: `CHAPTER ${String(dividerIndex).padStart(2, "0")}`,
        title: item.seasonTitle,
        dateLabel: item.year,
        body: "월별 대화 흐름을 여는 구간 페이지입니다.",
        heroImage: null,
        galleryImages: [],
        author: "",
        hashtags: "",
        publisher: "",
        estimatedPageCount: item.estimatedPageCount,
        hidden: false,
        notes: ["divider 페이지는 pagePlan 기준으로만 렌더링합니다."],
        originalBody: "월별 대화 흐름을 여는 구간 페이지입니다.",
        fieldSources: {
          title: plannerSource,
          date: plannerSource,
          body: "auto",
          image: "auto",
          template: "auto",
        },
      });
      pageNumber += item.estimatedPageCount;
      return;
    }

    if (item.kind === "publish") {
      pages.push({
        id: `${input.draft.id}-publish-${pageNumber}`,
        kind: "publish",
        template: "publish",
        pageNumber,
        pageLabel,
        chapterLabel: "FINAL NOTE",
        title: item.title,
        dateLabel: item.publishDate,
        body: [item.author, item.hashtags, item.publisher].join("\n"),
        heroImage: input.photos[0] ?? null,
        galleryImages: [],
        author: item.author,
        hashtags: item.hashtags,
        publisher: item.publisher,
        estimatedPageCount: item.estimatedPageCount,
        hidden: false,
        notes: ["마지막 발행 정보 페이지입니다."],
        originalBody: [item.author, item.hashtags, item.publisher].join("\n"),
        fieldSources: {
          title: plannerSource,
          date: plannerSource,
          body: plannerSource,
          image: input.photos[0] ? plannerSource : "auto",
          template: "auto",
        },
      });
      pageNumber += item.estimatedPageCount;
      return;
    }

    contentIndex += 1;

    if (item.suggestedContentTemplate === "diary-gallery") {
      const galleryImages = takePhotos(GALLERY_PAGE_SIZE);

      pages.push({
        id: `${input.draft.id}-content-${pageNumber}`,
        kind: "content",
        template: "diary-gallery",
        pageNumber,
        pageLabel,
        chapterLabel: `EPISODE ${String(contentIndex).padStart(2, "0")}`,
        title: item.contentTitle,
        dateLabel: item.contentDate,
        body: item.contentBody,
        heroImage: null,
        galleryImages,
        author: "",
        hashtags: "",
        publisher: "",
        estimatedPageCount: item.estimatedPageCount,
        hidden: false,
        notes: [
          `갤러리 페이지는 pagePlan 기준으로 렌더링하며 업로드한 사진을 최대 ${GALLERY_PAGE_SIZE}장까지 미리 보여줍니다.`,
        ],
        originalBody: item.contentBody,
        fieldSources: {
          title: plannerSource,
          date: plannerSource,
          body: plannerSource,
          image: galleryImages.length > 0 ? plannerSource : "auto",
          template: "auto",
        },
      });
      pageNumber += item.estimatedPageCount;
      return;
    }

    const heroImage =
      item.suggestedContentTemplate === "diary-cover-photo"
        ? takePhotos(1)[0] ?? null
        : null;

    pages.push({
      id: `${input.draft.id}-content-${pageNumber}`,
      kind: "content",
      template: item.suggestedContentTemplate,
      pageNumber,
      pageLabel,
      chapterLabel: `EPISODE ${String(contentIndex).padStart(2, "0")}`,
      title: item.contentTitle,
      dateLabel: item.contentDate,
      body: item.contentBody,
      heroImage:
        item.suggestedContentTemplate === "diary-cover-photo" ? heroImage : null,
      galleryImages: [],
      author: "",
      hashtags: "",
      publisher: "",
      estimatedPageCount: item.estimatedPageCount,
      hidden: false,
      notes: [
        item.suggestedContentTemplate === "diary-cover-photo"
          ? "대표 장면 내지는 pagePlan 기준으로 한 블록으로 보여줍니다."
          : "긴 본문 내지는 pagePlan 기준으로 한 블록으로 보여줍니다.",
      ],
      originalBody: item.contentBody,
      fieldSources: {
        title: plannerSource,
        date: plannerSource,
        body: plannerSource,
        image: heroImage ? plannerSource : "auto",
        template: plannerSource,
      },
    });
    pageNumber += item.estimatedPageCount;
  });

  return pages.length > 0 ? pages : buildFallbackPages(input);
}

function normalizePages(value: unknown): WorkspacePage[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  return value as WorkspacePage[];
}

function readSavedPages(draftId: string) {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(storageKey(draftId));

    if (!raw) {
      return null;
    }

    return normalizePages(JSON.parse(raw));
  } catch {
    return null;
  }
}

function persistPages(draftId: string, pages: WorkspacePage[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(storageKey(draftId), JSON.stringify(pages));
}

export function readPagePlanOverrideForDraft(draftId: string) {
  const pages = readSavedPages(draftId);

  if (!pages) {
    return null;
  }

  return pages.map<WorkspacePagePlanOverrideItem>((page) => {
    if (page.kind === "divider") {
      const chapterNum = page.chapterLabel
        .replace(/^CHAPTER\s+/i, "")
        .trim()
        .padStart(2, "0");

      return {
        kind: "divider",
        chapterNum,
        seasonTitle: page.title,
        year: page.dateLabel,
      };
    }

    if (page.kind === "publish") {
      return {
        kind: "publish",
        title: page.title,
        publishDate: page.dateLabel,
        author: page.author,
        hashtags: page.hashtags,
        publisher: page.publisher,
      };
    }

    return {
      kind: "content",
      suggestedContentTemplate: isDraftContentTemplate(page.template)
        ? page.template
        : "diary-long-text",
      contentDate: page.dateLabel,
      contentTitle: page.title,
      contentBody: page.body,
      assignedPhotoNames: [
        ...(page.heroImage?.name ? [page.heroImage.name] : []),
        ...page.galleryImages
          .map((photo) => photo.name)
          .filter((name): name is string => Boolean(name)),
      ],
    };
  });
}

function firstSelectablePageId(pages: WorkspacePage[]) {
  return pages.find((page) => !page.hidden)?.id ?? null;
}

export function DraftPagePlanWorkspace({
  draft,
  uploadSelection,
}: DraftPagePlanWorkspaceProps) {
  const photos = useMemo(
    () => buildUploadPhotos(uploadSelection, draft),
    [draft, uploadSelection],
  );
  const initialPages = useMemo(() => {
    if (uploadSelection?.pagePlan.length) {
      return buildPagesFromUploadSelection({
        draft,
        uploadSelection,
        photos,
      });
    }

    return buildFallbackPages({
      draft,
      photos,
    });
  }, [draft, photos, uploadSelection]);
  const initialResolvedPages = readSavedPages(draft.id) ?? initialPages;
  const initialSelectedPageId = firstSelectablePageId(initialResolvedPages);
  const [pages, setPages] = useState<WorkspacePage[]>(() => initialResolvedPages);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(
    initialSelectedPageId,
  );
  const [editorPage, setEditorPage] = useState<WorkspacePage | null>(() =>
    initialSelectedPageId
      ? (initialResolvedPages.find((page) => page.id === initialSelectedPageId) ??
          null)
      : null,
  );
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const visiblePages = useMemo(
    () => pages.filter((page) => !page.hidden),
    [pages],
  );
  const selectedPage =
    pages.find((page) => page.id === selectedPageId) ?? visiblePages[0] ?? null;
  const previewPage = editorPage?.id === selectedPage?.id ? editorPage : selectedPage;
  const hasPendingChanges =
    Boolean(selectedPage && editorPage) &&
    JSON.stringify(selectedPage) !== JSON.stringify(editorPage);

  function updateEditorPage(
    updater: (previous: WorkspacePage) => WorkspacePage,
  ) {
    setEditorPage((previous) => (previous ? updater(previous) : previous));
  }

  function commitCurrentPage(message: string) {
    if (!editorPage) {
      return;
    }

    setPages((previous) => {
      const nextPages = previous.map((page) =>
        page.id === editorPage.id ? editorPage : page,
      );

      persistPages(draft.id, nextPages);
      return nextPages;
    });
    setSaveMessage(message);
  }

  function selectPage(pageId: string) {
    startTransition(() => {
      setSelectedPageId(pageId);
      setEditorPage(pages.find((page) => page.id === pageId) ?? null);
      setSaveMessage(null);
    });
  }

  if (!previewPage) {
    return null;
  }

  const isContentPage = previewPage.kind === "content";
  const isPublishPage = previewPage.kind === "publish";
  const isDividerPage = previewPage.kind === "divider";
  const detailTitle =
    isDividerPage ? "구간 제목" : isPublishPage ? "발행 페이지 제목" : "에피소드 제목";
  const detailDate = isDividerPage ? "연도" : isPublishPage ? "발행일" : "날짜";
  const detailBody =
    isDividerPage ? "구간 설명" : isPublishPage ? "발행 메모" : "요약된 대화 내용";

  return (
      <section className="grid gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(22rem,0.8fr)]">
        <div className="min-w-0 space-y-4 rounded-[1.5rem] border border-[rgba(193,198,215,0.24)] bg-white p-4 shadow-[0_20px_60px_-36px_rgba(15,23,42,0.18)] sm:rounded-[2rem] sm:p-5">
          <div className="-mx-1 overflow-x-auto pb-2 pl-1 pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex min-w-max gap-3">
              {visiblePages.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => selectPage(page.id)}
                  className={cn(
                    "w-[8.75rem] shrink-0 rounded-[1rem] border px-3 py-3 text-left transition-all sm:w-[10.5rem] sm:rounded-[1.15rem] sm:px-4",
                    page.id === previewPage.id
                      ? "border-[color:var(--ui-color-primary)] bg-[rgba(0,88,188,0.08)] shadow-[0_18px_34px_-24px_rgba(0,88,188,0.34)]"
                      : "border-[rgba(193,198,215,0.28)] bg-[rgba(248,250,252,0.96)] hover:border-[rgba(0,88,188,0.24)] hover:bg-white",
                  )}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ui-color-muted)]">
                    {page.pageLabel}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                    {page.title}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0 rounded-[1.35rem] border border-[rgba(193,198,215,0.24)] bg-[rgba(248,250,252,0.92)] p-3 sm:rounded-[1.75rem] sm:p-5">
            <div className="w-full max-w-full overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:pb-0">
              <div className="w-max min-w-[34rem] sm:min-w-[40rem] lg:min-w-0 lg:w-full lg:max-w-[54rem] lg:mx-auto">
                <div className="flex min-h-[34rem] flex-col overflow-hidden rounded-[0.4rem] border-l-4 border-[color:var(--ui-color-primary)] bg-white p-5 shadow-[0_32px_72px_-34px_rgba(15,23,42,0.2)] sm:min-h-[44rem] sm:p-8 lg:min-h-[52rem] lg:p-10">
                <div className="mb-6 flex items-start justify-between gap-4 sm:mb-10">
                  <span className="text-xs font-medium uppercase tracking-[0.28em] text-[color:var(--ui-color-muted)]">
                    {previewPage.chapterLabel}
                  </span>
                  <span className="text-xs font-medium text-[color:var(--ui-color-muted)]">
                    {previewPage.pageLabel}
                  </span>
                </div>

                {previewPage.kind === "divider" ? (
                  <div className="flex h-full flex-col justify-center gap-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-muted)]">
                      Divider
                    </p>
                    <h3 className="max-w-[28rem] text-3xl font-bold leading-[1.08] tracking-[-0.04em] text-[color:var(--ui-color-foreground)] sm:text-4xl lg:text-5xl">
                      {previewPage.title}
                    </h3>
                    <p className="max-w-[24rem] text-base leading-7 text-[color:var(--ui-color-muted)] sm:text-lg sm:leading-8">
                      {previewPage.body}
                    </p>
                  </div>
                ) : isPublishPage ? (
                  <div className="flex h-full flex-col justify-between gap-8">
                    <div className="space-y-4">
                      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-muted)]">
                        Publish
                      </p>
                      <h3 className="text-2xl font-bold tracking-[-0.04em] text-[color:var(--ui-color-foreground)] sm:text-3xl lg:text-4xl">
                        {previewPage.title}
                      </h3>
                      <p className="text-sm leading-7 text-[color:var(--ui-color-muted)]">
                        {previewPage.dateLabel}
                      </p>
                    </div>
                    {previewPage.heroImage ? (
                      <div className="overflow-hidden rounded-[1.2rem]">
                        <img
                          src={previewPage.heroImage.src}
                          alt={previewPage.heroImage.alt}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="space-y-2 text-sm leading-7 text-[color:var(--ui-color-foreground)]">
                      <p>{previewPage.author}</p>
                      <p>{previewPage.hashtags}</p>
                      <p>{previewPage.publisher}</p>
                    </div>
                  </div>
                ) : previewPage.template === "diary-gallery" ? (
                  <div className="flex h-full flex-col gap-6">
                    <div className="space-y-3">
                      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-muted)]">
                        {formatTemplateLabel("diary-gallery", draft.contentTemplate.options)}
                      </p>
                      <h3 className="text-2xl font-bold leading-[1.08] tracking-[-0.04em] text-[color:var(--ui-color-foreground)] sm:text-3xl lg:text-4xl">
                        {previewPage.title}
                      </h3>
                      <p className="text-sm font-medium text-[color:var(--ui-color-muted)]">
                        {previewPage.dateLabel}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      {previewPage.galleryImages.map((photo) => (
                        <div
                          key={`${previewPage.id}-${photo.src}`}
                          className="overflow-hidden rounded-[1rem] bg-[rgba(241,245,249,0.9)]"
                        >
                          <img
                            src={photo.src}
                            alt={photo.alt}
                            className="aspect-[4/3] w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                    <p className="mt-auto text-sm leading-7 text-[color:var(--ui-color-foreground)] sm:text-base sm:leading-8">
                      {previewPage.body}
                    </p>
                  </div>
                ) : previewPage.template === "diary-cover-photo" ? (
                  <div className="flex h-full flex-col gap-6">
                    <div className="space-y-3">
                      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-muted)]">
                        {formatTemplateLabel("diary-cover-photo", draft.contentTemplate.options)}
                      </p>
                      <h3 className="text-2xl font-bold leading-[1.08] tracking-[-0.04em] text-[color:var(--ui-color-foreground)] sm:text-3xl lg:text-4xl">
                        {previewPage.title}
                      </h3>
                      <p className="text-sm font-medium text-[color:var(--ui-color-muted)]">
                        {previewPage.dateLabel}
                      </p>
                    </div>
                    {previewPage.heroImage ? (
                      <div className="overflow-hidden rounded-[1.25rem]">
                        <img
                          src={previewPage.heroImage.src}
                          alt={previewPage.heroImage.alt}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <p className="mt-auto text-base leading-8 text-[color:var(--ui-color-foreground)] sm:text-lg sm:leading-9">
                      {previewPage.body}
                    </p>
                  </div>
                ) : (
                  <div className="flex h-full flex-col gap-6">
                    <div className="space-y-3">
                      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-muted)]">
                        {formatTemplateLabel("diary-long-text", draft.contentTemplate.options)}
                      </p>
                      <h3 className="text-2xl font-bold leading-[1.08] tracking-[-0.04em] text-[color:var(--ui-color-foreground)] sm:text-3xl lg:text-4xl">
                        {previewPage.title}
                      </h3>
                      <p className="text-sm font-medium text-[color:var(--ui-color-muted)]">
                        {previewPage.dateLabel}
                      </p>
                    </div>
                    <div className="rounded-[1.1rem] border border-[rgba(193,198,215,0.24)] bg-[rgba(248,250,252,0.92)] px-4 py-5 sm:rounded-[1.3rem] sm:px-6 sm:py-8">
                      <p className="whitespace-pre-wrap text-base leading-8 text-[color:var(--ui-color-foreground)] sm:text-lg sm:leading-9 lg:text-xl lg:leading-10">
                        {previewPage.body}
                      </p>
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="min-w-0 rounded-[1.5rem] border border-[rgba(193,198,215,0.24)] bg-white p-4 shadow-[0_20px_60px_-36px_rgba(15,23,42,0.18)] sm:rounded-[2rem] sm:p-6 xl:max-h-[72rem] xl:overflow-y-auto">
          <div className="flex h-full flex-col gap-6">
            <div className="space-y-2">
              <h3 className="text-xl font-semibold tracking-[-0.03em] text-[color:var(--ui-color-foreground)] sm:text-2xl">
                페이지 편집
              </h3>
              <p className="text-sm leading-6 text-[color:var(--ui-color-muted)]">
                {previewPage.chapterLabel} 페이지의 제목, 날짜, 본문, 템플릿을 조정합니다.
              </p>
            </div>

            {isContentPage ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                    템플릿
                  </p>
                  {editorPage ? (
                    <Badge
                      variant={sourceTone(editorPage.fieldSources.template)}
                      className="border-transparent"
                    >
                      {sourceLabel(editorPage.fieldSources.template)}
                    </Badge>
                  ) : null}
                </div>
                <div className="grid gap-2">
                  {draft.contentTemplate.options.map((option) => {
                    const checked = editorPage?.template === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          updateEditorPage((previous) => ({
                            ...previous,
                            template: option.value,
                            heroImage:
                              option.value === "diary-cover-photo"
                                ? photos[0] ?? null
                                : null,
                            galleryImages:
                              option.value === "diary-gallery"
                                ? photos.slice(0, GALLERY_PAGE_SIZE)
                                : [],
                            fieldSources: {
                              ...previous.fieldSources,
                              template: "user",
                              image: previous.fieldSources.image,
                            },
                          }))
                        }
                        className={cn(
                          "rounded-[0.9rem] border px-3 py-3 text-left transition-colors sm:rounded-[1rem] sm:px-4",
                          checked
                            ? "border-[color:var(--ui-color-primary)] bg-[rgba(0,88,188,0.08)]"
                            : "border-[rgba(193,198,215,0.28)] bg-[rgba(248,250,252,0.92)] hover:bg-white",
                        )}
                      >
                        <p className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                          {option.label}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[color:var(--ui-color-muted)]">
                          {option.parameterPreview}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                    {detailTitle}
                  </label>
                  {editorPage ? (
                    <Badge
                      variant={sourceTone(editorPage.fieldSources.title)}
                      className="border-transparent"
                    >
                      {sourceLabel(editorPage.fieldSources.title)}
                    </Badge>
                  ) : null}
                </div>
                <Input
                  value={editorPage?.title ?? ""}
                  onChange={(event) =>
                    updateEditorPage((previous) => ({
                      ...previous,
                      title: event.target.value,
                      fieldSources: {
                        ...previous.fieldSources,
                        title: "user",
                      },
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                    {detailDate}
                  </label>
                  {editorPage ? (
                    <Badge
                      variant={sourceTone(editorPage.fieldSources.date)}
                      className="border-transparent"
                    >
                      {sourceLabel(editorPage.fieldSources.date)}
                    </Badge>
                  ) : null}
                </div>
                <Input
                  value={editorPage?.dateLabel ?? ""}
                  onChange={(event) =>
                    updateEditorPage((previous) => ({
                      ...previous,
                      dateLabel: event.target.value,
                      fieldSources: {
                        ...previous.fieldSources,
                        date: "user",
                      },
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                    {detailBody}
                  </label>
                  {editorPage ? (
                    <Badge
                      variant={sourceTone(editorPage.fieldSources.body)}
                      className="border-transparent"
                    >
                      {sourceLabel(editorPage.fieldSources.body)}
                    </Badge>
                  ) : null}
                </div>
                <Textarea
                  rows={6}
                  value={editorPage?.body ?? ""}
                  onChange={(event) =>
                    updateEditorPage((previous) => ({
                      ...previous,
                      body: event.target.value,
                      fieldSources: {
                        ...previous.fieldSources,
                        body: "user",
                      },
                    }))
                  }
                />
                {isContentPage ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      className="text-sm font-semibold text-[color:var(--ui-color-primary)]"
                      onClick={() =>
                        updateEditorPage((previous) => ({
                          ...previous,
                          body: previous.originalBody,
                          fieldSources: {
                            ...previous.fieldSources,
                            body: previous.fieldSources.body === "ai" ? "ai" : "auto",
                          },
                        }))
                      }
                    >
                      추천 문구로 되돌리기
                    </button>
                  </div>
                ) : null}
              </div>

              {(previewPage.heroImage || previewPage.galleryImages.length > 0) && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                      사진 미리보기
                    </p>
                    {editorPage ? (
                      <Badge
                        variant={sourceTone(editorPage.fieldSources.image)}
                        className="border-transparent"
                      >
                        {sourceLabel(editorPage.fieldSources.image)}
                      </Badge>
                    ) : null}
                  </div>
                  {previewPage.template === "diary-gallery" ? (
                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      {previewPage.galleryImages.map((photo) => (
                        <div
                          key={`${previewPage.id}-editor-${photo.src}`}
                          className="overflow-hidden rounded-[1rem] border border-[rgba(193,198,215,0.24)]"
                        >
                          <img
                            src={photo.src}
                            alt={photo.alt}
                            className="aspect-[4/3] w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : previewPage.heroImage ? (
                    <div className="overflow-hidden rounded-[1rem] border border-[rgba(193,198,215,0.24)]">
                      <img
                        src={previewPage.heroImage.src}
                        alt={previewPage.heroImage.alt}
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {previewPage.notes.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                  편집 메모
                </p>
                <div className="space-y-2">
                  {previewPage.notes.map((note) => (
                    <div
                      key={note}
                      className="rounded-[1rem] border border-[rgba(193,198,215,0.24)] bg-[rgba(248,250,252,0.92)] px-4 py-3 text-sm leading-6 text-[color:var(--ui-color-muted)]"
                    >
                      {note}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-auto space-y-3 border-t border-[rgba(193,198,215,0.24)] pt-5">
              {saveMessage ? (
                <p className="text-sm font-medium text-[color:var(--ui-color-primary)]">
                  {saveMessage}
                </p>
              ) : null}
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1 rounded-[1.1rem] py-3 text-base font-semibold"
                  disabled={!hasPendingChanges}
                  onClick={() => commitCurrentPage("선택 페이지를 임시 저장했습니다.")}
                >
                  임시 저장
                </Button>
                <Button
                  type="button"
                  className="flex-1 rounded-[1.1rem] py-3 text-base font-semibold"
                  disabled={!hasPendingChanges}
                  onClick={() => commitCurrentPage("선택 페이지 수정이 반영되었습니다.")}
                >
                  수정 완료
                </Button>
              </div>
            </div>
          </div>
        </aside>
      </section>
  );
}
