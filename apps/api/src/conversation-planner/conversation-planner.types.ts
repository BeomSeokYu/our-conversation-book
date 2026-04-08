import type { ParsedKakaoExport } from '../kakao-import/kakao-export.types';
import {
  KAKAO_CONVERSATION_BOOK_PRODUCT,
  type KakaoConversationBookContentTemplate,
} from '../product-config/kakao-conversation-book-product';

export const CONVERSATION_BOOK_REQUIREMENTS = {
  productCode: KAKAO_CONVERSATION_BOOK_PRODUCT.code,
  productName: KAKAO_CONVERSATION_BOOK_PRODUCT.displayName,
  bookSpecUid: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.bookSpecUid,
  bookSpecName: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.bookSpecName,
  minimumPageCount: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.minimumPageCount,
  theme: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.theme,
} as const;

export type ConversationContentTemplate = KakaoConversationBookContentTemplate;

export type ConversationPlannerImplementation = 'heuristic' | 'live';

export type ConversationPlannerMode = {
  configured: 'auto' | 'live' | 'heuristic';
  effective: 'live' | 'heuristic';
};

export type ConversationPlanningParsedEpisode = {
  episodeDate: string;
  messageCount: number;
  photoMessageCount: number;
  estimatedPageCount: number;
};

export type ConversationPlanningScenePreview = {
  episodeDate: string;
  title: string;
  body: string;
  messageCount: number;
  photoMessageCount: number;
  estimatedPageCount: number;
};

export type ConversationPlanningContentPlanItem = {
  episodeDate: string;
  suggestedContentTemplate: ConversationContentTemplate;
  contentDate: string;
  contentTitle: string;
  contentBody: string;
  estimatedPageCount: number;
};

export type ConversationPlanningPagePlanItem =
  | {
      kind: 'divider';
      chapterNum: string;
      seasonTitle: string;
      year: string;
      estimatedPageCount: number;
    }
  | {
      kind: 'content';
      suggestedContentTemplate: ConversationContentTemplate;
      contentDate: string;
      contentTitle: string;
      contentBody: string;
      estimatedPageCount: number;
    }
  | {
      kind: 'publish';
      title: string;
      publishDate: string;
      author: string;
      hashtags: string;
      publisher: string;
      estimatedPageCount: number;
    };

export type ConversationPlanningArtifacts = {
  implementation: ConversationPlannerImplementation;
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
    format: 'txt' | 'csv';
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
    episodes: ConversationPlanningParsedEpisode[];
  };
  assemblyDraft: {
    suggestedCoverTitle: string;
    suggestedDateRange: string | null;
    suggestedHeroPhotoLabel: string;
    suggestedContentTemplate: ConversationContentTemplate;
    suggestedContentDate: string | null;
    suggestedContentTitle: string;
    suggestedContentBody: string;
    suggestedFinalizationNote: string;
    txtPreview: string | null;
    episodesPreview: ConversationPlanningScenePreview[];
    contentPlan: ConversationPlanningContentPlanItem[];
    pagePlan: ConversationPlanningPagePlanItem[];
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
    reasonCode: 'insufficient-pages' | null;
    message: string;
  };
};

export type ConversationRepresentativeLine = {
  speaker: string;
  kind: 'text' | 'photo' | 'file';
  text: string;
};

export type ConversationSceneCandidate = {
  sceneId: string;
  episodeDate: string;
  firstSentAt: string;
  lastSentAt: string;
  messageCount: number;
  photoMessageCount: number;
  estimatedPageCount: number;
  heuristicTemplate: ConversationContentTemplate;
  heuristicTitle: string;
  heuristicBody: string;
  representativeLines: ConversationRepresentativeLine[];
};

export type ConversationPlannerScene = {
  sourceSceneIds: string[];
  episodeDate: string;
  title: string;
  body: string;
  template: ConversationContentTemplate;
  messageCount: number;
  photoMessageCount: number;
  estimatedPageCount: number;
};

export type ConversationPlanningContext = {
  parsed: ParsedKakaoExport;
  participants: string[];
  totalPhotoCount: number;
  longestTextMessage: string | null;
  parsedSummary: ConversationPlanningArtifacts['parsed'];
  candidateScenes: ConversationSceneCandidate[];
};

export interface ConversationPlanner {
  planConversation(
    parsed: ParsedKakaoExport,
  ): Promise<ConversationPlanningArtifacts>;
}
