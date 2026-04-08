import { ConversationPlannerRuntimeService } from './conversation-planner-runtime.service';
import type { ConversationPlanningArtifacts } from './conversation-planner.types';
import type { ParsedKakaoExport } from '../kakao-import/kakao-export.types';

const parsed: ParsedKakaoExport = {
  provider: 'kakao',
  format: 'txt',
  metadata: {
    conversationTitle: '민아 님과 카카오톡 대화',
    exportedAt: null,
  },
  messages: [],
};

const heuristicArtifacts: ConversationPlanningArtifacts = {
  implementation: 'heuristic',
  product: {
    code: 'kakao-conversation-book-standard',
    displayName: '카카오톡 대화책 Standard',
    description:
      '카카오톡 대화를 SweetBook 일기장B 테마의 A4 소프트커버 포토북으로 정리하는 단일 상품 번들입니다.',
    theme: '일기장B',
    bookSpecUid: 'PHOTOBOOK_A4_SC',
    bookSpecName: 'A4 소프트커버 포토북',
    minimumPageCount: 24,
  },
  parsed: {
    format: 'txt',
    participantNames: ['민아', '도윤'],
    messageCount: 0,
    kindCounts: {
      text: 0,
      photo: 0,
      file: 0,
    },
    dateRange: {
      start: null,
      end: null,
    },
    episodes: [],
  },
  assemblyDraft: {
    suggestedCoverTitle: '민아와 도윤의 기록',
    suggestedDateRange: null,
    suggestedHeroPhotoLabel: '대표 장면',
    suggestedContentTemplate: 'diary-long-text',
    suggestedContentDate: null,
    suggestedContentTitle: '민아와 도윤의 기록',
    suggestedContentBody: '',
    suggestedFinalizationNote: 'fallback',
    txtPreview: null,
    episodesPreview: [],
    contentPlan: [],
    pagePlan: [],
  },
  validation: {
    productCode: 'kakao-conversation-book-standard',
    productName: '카카오톡 대화책 Standard',
    bookSpecUid: 'PHOTOBOOK_A4_SC',
    bookSpecName: 'A4 소프트커버 포토북',
    estimatedPageCount: 0,
    minimumPageCount: 24,
    missingPageCount: 24,
    canStartBookCreation: false,
    reasonCode: 'insufficient-pages',
    message: 'fallback',
  },
};

describe('ConversationPlannerRuntimeService', () => {
  const originalApiKey = process.env.OPENAI_API_KEY;
  const originalMode = process.env.CONVERSATION_PLANNER_MODE;

  afterEach(() => {
    process.env.OPENAI_API_KEY = originalApiKey;
    process.env.CONVERSATION_PLANNER_MODE = originalMode;
  });

  it('uses heuristic planning when no OpenAI key is present', async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.CONVERSATION_PLANNER_MODE;
    const heuristic = {
      planConversation: jest.fn().mockResolvedValue(heuristicArtifacts),
    };
    const live = {
      planConversation: jest.fn(),
    };
    const service = new ConversationPlannerRuntimeService(
      heuristic as never,
      live as never,
    );

    await expect(service.planConversation(parsed)).resolves.toEqual(
      heuristicArtifacts,
    );
    expect(live.planConversation).not.toHaveBeenCalled();
  });

  it('falls back to heuristic planning when live planning fails', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    const heuristic = {
      planConversation: jest.fn().mockResolvedValue(heuristicArtifacts),
    };
    const live = {
      planConversation: jest
        .fn()
        .mockRejectedValue(new Error('planner failed')),
    };
    const service = new ConversationPlannerRuntimeService(
      heuristic as never,
      live as never,
    );

    await expect(service.planConversation(parsed)).resolves.toEqual(
      heuristicArtifacts,
    );
    expect(live.planConversation).toHaveBeenCalledWith(parsed);
    expect(heuristic.planConversation).toHaveBeenCalledWith(parsed);
  });
});
