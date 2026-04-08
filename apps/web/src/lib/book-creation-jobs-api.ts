import { resolveActorHeaders } from "./account-auth-api";
import { resolveApiBaseUrl } from "./demo-api";

export type BookCreationJobRecord = {
  jobId: string;
  status: "processing" | "ready" | "failed";
  phase:
    | "parsing"
    | "planning"
    | "creating_book"
    | "uploading_photo"
    | "building_cover"
    | "building_pages"
    | "finalizing"
    | "ready"
    | "failed";
  progress: number;
  createdAt: string;
  updatedAt: string;
  product: {
    code: string;
    displayName: string;
    description: string;
    theme: string;
    bookSpecUid: string;
    bookSpecName: string;
    minimumPageCount: number;
  };
  input: {
    fileName: string;
    format: "txt" | "csv";
    hasPhoto: boolean;
  };
  preview: {
    parsed: {
      format: "txt" | "csv";
      participantNames: string[];
      messageCount: number;
      kindCounts: {
        text: number;
        photo: number;
        file: number;
      };
      dateRange: {
        start: string | null;
        end: string | null;
      };
      episodes: Array<{
        episodeDate: string;
        messageCount: number;
        photoMessageCount: number;
        estimatedPageCount: number;
      }>;
    };
    assemblyDraft: {
      suggestedCoverTitle: string;
      suggestedDateRange: string | null;
      suggestedHeroPhotoLabel: string;
      suggestedContentTemplate:
        | "diary-cover-photo"
        | "diary-gallery"
        | "diary-long-text";
      suggestedContentDate: string | null;
      suggestedContentTitle: string;
      suggestedContentBody: string;
      suggestedFinalizationNote: string;
      txtPreview: string | null;
      episodesPreview: Array<{
        episodeDate: string;
        title: string;
        body: string;
        messageCount: number;
        photoMessageCount: number;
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
      pagePlan: Array<Record<string, unknown>>;
    };
  };
  result?: {
    implementation: "live" | "demo";
    bookUid: string;
    bookSpecUid: string;
    bookSpecName: string;
    title: string;
    pageCount: number;
    finalizedAt: string | null;
    canOrder: boolean;
    minimumPageCount: number;
    missingPageCount: number;
    contentTemplateSequence: string[];
  };
  errorMessage?: string;
};

export type BookCreationJobSummary = {
  jobId: string;
  status: "processing" | "ready" | "failed";
  phase: BookCreationJobRecord["phase"];
  progress: number;
  createdAt: string;
  updatedAt: string;
  title: string;
  summary: string;
  productCode: string;
  productName: string;
  canOrder: boolean | null;
  pageCount: number | null;
  minimumPageCount: number | null;
};

type JobListResponse = {
  items: BookCreationJobSummary[];
};

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as {
      message?: string | string[];
      error?: string;
    };

    if (Array.isArray(payload.message) && payload.message.length > 0) {
      return payload.message.join(", ");
    }

    if (typeof payload.message === "string" && payload.message.length > 0) {
      return payload.message;
    }

    if (typeof payload.error === "string" && payload.error.length > 0) {
      return payload.error;
    }
  } catch {}

  return "책 만들기 작업 요청에 실패했습니다.";
}

export async function createBookCreationJob(input: {
  fileName: string;
  content: string;
  format?: "txt" | "csv";
  preview?: BookCreationJobRecord["preview"];
  pagePlanOverride?: Array<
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
      }
  >;
  photoAssets?: Array<{
    name: string;
    mimeType: string;
    bytesBase64: string;
    capturedOn?: string | null;
  }>;
  primaryPhotoName?: string | null;
  primaryPhotoMimeType?: string | null;
  primaryPhotoBytesBase64?: string | null;
}) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  Object.assign(headers, await resolveActorHeaders());

  const response = await fetch(`${resolveApiBaseUrl()}/api/book-creation-jobs`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as BookCreationJobRecord;
}

export async function fetchBookCreationJob(jobId: string) {
  const response = await fetch(
    `${resolveApiBaseUrl()}/api/book-creation-jobs/${jobId}`,
    {
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as BookCreationJobRecord;
}

export async function fetchBookCreationJobSummaries() {
  const response = await fetch(`${resolveApiBaseUrl()}/api/book-creation-jobs`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as JobListResponse;
}
