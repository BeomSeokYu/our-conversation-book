import { resolveApiBaseUrl } from "./demo-api";

export type KakaoUploadPreviewResponse = {
  implementation: "heuristic" | "live";
  product: {
    code: string;
    displayName: string;
    description: string;
    theme: string;
    bookSpecUid: string;
    bookSpecName: string;
    minimumPageCount: number;
  };
  parsed: {
    format: "txt" | "csv";
    metadata: {
      conversationTitle: string | null;
      exportedAt: string | null;
    };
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
  };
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
  };
};

const inflightPreviewRequests = new Map<
  string,
  Promise<KakaoUploadPreviewResponse>
>();
const resolvedPreviewCache = new Map<string, KakaoUploadPreviewResponse>();

function createPreviewCacheKey(input: { fileName: string; content: string }) {
  return `${input.fileName}::${input.content}`;
}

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

  return "카카오 업로드 미리보기를 만들지 못했습니다.";
}

export async function fetchKakaoUploadPreview(input: {
  fileName: string;
  content: string;
}) {
  const cacheKey = createPreviewCacheKey(input);
  const cached = resolvedPreviewCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const inflight = inflightPreviewRequests.get(cacheKey);

  if (inflight) {
    return inflight;
  }

  const request = (async () => {
    const response = await fetch(
      `${resolveApiBaseUrl()}/api/uploads/kakao/preview`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(input),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      throw new Error(await readErrorMessage(response));
    }

    const preview = (await response.json()) as KakaoUploadPreviewResponse;

    resolvedPreviewCache.set(cacheKey, preview);
    return preview;
  })().finally(() => {
    inflightPreviewRequests.delete(cacheKey);
  });

  inflightPreviewRequests.set(cacheKey, request);
  return request;
}
