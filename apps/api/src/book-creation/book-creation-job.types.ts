import type { ConversationPlanningArtifacts } from '../conversation-planner/conversation-planner.types';

export type BookCreationJobStatus = 'processing' | 'ready' | 'failed';

export type BookCreationJobPhase =
  | 'parsing'
  | 'planning'
  | 'creating_book'
  | 'uploading_photo'
  | 'building_cover'
  | 'building_pages'
  | 'finalizing'
  | 'ready'
  | 'failed';

export type BookCreationJobInput = {
  fileName: string;
  content: string;
  format?: 'txt' | 'csv';
  preview?: BookCreationJobPreview;
  pagePlanOverride?: Array<
    | {
        kind: 'divider';
        chapterNum: string;
        seasonTitle: string;
        year: string;
      }
    | {
        kind: 'publish';
        title: string;
        publishDate: string;
        author: string;
        hashtags: string;
        publisher: string;
      }
    | {
        kind: 'content';
        suggestedContentTemplate:
          | 'diary-cover-photo'
          | 'diary-gallery'
          | 'diary-long-text';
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
};

export type BookCreationJobPreview = Pick<
  ConversationPlanningArtifacts,
  'parsed' | 'assemblyDraft'
>;

export type BookCreationJobRecord = {
  jobId: string;
  status: BookCreationJobStatus;
  phase: BookCreationJobPhase;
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
    format: 'txt' | 'csv';
    hasPhoto: boolean;
  };
  preview: BookCreationJobPreview;
  result?: {
    implementation: 'live' | 'demo';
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

export type BookCreationJobSummary = Pick<
  BookCreationJobRecord,
  'jobId' | 'status' | 'phase' | 'progress' | 'createdAt' | 'updatedAt'
> & {
  title: string;
  summary: string;
  productCode: string;
  productName: string;
  canOrder: boolean | null;
  pageCount: number | null;
  minimumPageCount: number | null;
};
