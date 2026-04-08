export const LATEST_UPLOAD_SELECTION_STORAGE_KEY =
  "latestSweetbookUploadSelection";

export type LatestUploadSelection = {
  plannerImplementation: "heuristic" | "live" | null;
  product: {
    code: string;
    displayName: string;
    description: string;
    theme: string;
    bookSpecUid: string;
    bookSpecName: string;
    minimumPageCount: number;
  } | null;
  txtFileName: string | null;
  txtContent: string | null;
  txtPreview: string | null;
  parsedFormat: "txt" | "csv" | null;
  participantNames: string[];
  messageCount: number;
  suggestedCoverTitle: string | null;
  suggestedDateRange: string | null;
  suggestedHeroPhotoLabel: string | null;
  suggestedContentTemplate:
    | "diary-cover-photo"
    | "diary-gallery"
    | "diary-long-text"
    | null;
  suggestedContentDate: string | null;
  suggestedContentTitle: string | null;
  suggestedContentBody: string | null;
  episodesPreview: Array<{
    episodeDate: string;
    title: string;
    body: string;
    messageCount: number;
    estimatedPageCount: number;
  }>;
  contentPlan: Array<{
    episodeDate: string;
    suggestedContentTemplate:
      | "diary-cover-photo"
      | "diary-gallery"
      | "diary-long-text";
    contentDate: string;
    contentTitle: string;
    contentBody: string;
    estimatedPageCount: number;
  }>;
  pagePlan: Array<
    | {
        kind: "divider";
        chapterNum: string;
        seasonTitle: string;
        year: string;
        estimatedPageCount: number;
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
        estimatedPageCount: number;
      }
    | {
        kind: "publish";
        title: string;
        publishDate: string;
        author: string;
        hashtags: string;
        publisher: string;
        estimatedPageCount: number;
      }
  >;
  validation: {
    productCode: string;
    productName: string;
    bookSpecUid: string;
    bookSpecName: string;
    estimatedPageCount: number;
    minimumPageCount: number;
    missingPageCount: number;
    canStartBookCreation: boolean;
    reasonCode: "insufficient-pages" | null;
    message: string;
  } | null;
  suggestedFinalizationNote: string | null;
  primaryPhotoName: string | null;
  primaryPhotoMimeType: string | null;
  primaryPhotoBytesBase64: string | null;
  photoAssets: Array<{
    name: string;
    mimeType: string;
    bytesBase64: string;
    capturedOn?: string | null;
  }>;
  photoCount: number;
  photoNames: string[];
  selectedAt: string;
};

export function defaultUploadSelection(): LatestUploadSelection {
  return {
    plannerImplementation: null,
    product: null,
    txtFileName: null,
    txtContent: null,
    txtPreview: null,
    parsedFormat: null,
    participantNames: [],
    messageCount: 0,
    suggestedCoverTitle: null,
    suggestedDateRange: null,
    suggestedHeroPhotoLabel: null,
    suggestedContentTemplate: null,
    suggestedContentDate: null,
    suggestedContentTitle: null,
    suggestedContentBody: null,
    episodesPreview: [],
    contentPlan: [],
    pagePlan: [],
    validation: null,
    suggestedFinalizationNote: null,
    primaryPhotoName: null,
    primaryPhotoMimeType: null,
    primaryPhotoBytesBase64: null,
    photoAssets: [],
    photoCount: 0,
    photoNames: [],
    selectedAt: new Date().toISOString(),
  };
}

export function storeLatestUploadSelection(selection: LatestUploadSelection) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    LATEST_UPLOAD_SELECTION_STORAGE_KEY,
    JSON.stringify(selection),
  );
}

export function readLatestUploadSelection() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(LATEST_UPLOAD_SELECTION_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as LatestUploadSelection;
  } catch {
    return null;
  }
}
