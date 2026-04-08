import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConversationPlannerRuntimeService } from './conversation-planner/conversation-planner-runtime.service';
import { KakaoExportParserService } from './kakao-import/kakao-export-parser.service';

describe('AppController', () => {
  let appController: AppController;
  let appService: { getHealth: jest.Mock };
  let conversationPlannerRuntimeService: { planConversation: jest.Mock };
  let kakaoExportParserService: { parse: jest.Mock };

  beforeEach(async () => {
    appService = {
      getHealth: jest.fn().mockResolvedValue({
        service: 'our-conversation-book-api',
        status: 'ok',
        database: 'connected',
        modes: {
          ai: 'auto',
          bookprint: 'auto',
        },
        time: '2026-04-05T00:00:00.000Z',
      }),
    };
    conversationPlannerRuntimeService = {
      planConversation: jest.fn().mockResolvedValue({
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
          format: 'csv',
          participantNames: ['민아', '도윤'],
          messageCount: 2,
          kindCounts: {
            text: 1,
            photo: 1,
            file: 0,
          },
          dateRange: {
            start: '2025-03-14',
            end: '2025-03-15',
          },
          episodes: [
            {
              episodeDate: '2025-03-14',
              messageCount: 2,
              photoMessageCount: 1,
              estimatedPageCount: 2,
            },
          ],
        },
        assemblyDraft: {
          suggestedCoverTitle: '민아와 도윤의 기록',
          suggestedDateRange: '2025.03.14 -\n2025.03.15',
          suggestedHeroPhotoLabel: '1장의 사진 중 대표 장면',
          suggestedContentTemplate: 'diary-long-text',
          suggestedContentDate: '3.14',
          suggestedContentTitle: '창가 자리 이야기',
          suggestedContentBody:
            '민아: 내일 카페 먼저 갈까?\n도윤: 대화도 같이 남기면 더 우리답겠지.',
          suggestedFinalizationNote:
            'CSV 업로드에서 2개 메시지와 2명의 화자를 확인했습니다. scene 1개 기준으로 cover/date/content 초깃값을 정리했습니다.',
          txtPreview: '내일 카페 먼저 갈까?',
          episodesPreview: [
            {
              episodeDate: '2025-03-14',
              title: '창가 자리 이야기',
              body: '민아: 내일 카페 먼저 갈까?\n도윤: 대화도 같이 남기면 더 우리답겠지.',
              messageCount: 2,
              photoMessageCount: 1,
              estimatedPageCount: 1,
            },
          ],
          contentPlan: [
            {
              episodeDate: '2025-03-14',
              suggestedContentTemplate: 'diary-long-text',
              contentDate: '3.14',
              contentTitle: '창가 자리 이야기',
              contentBody:
                '민아: 내일 카페 먼저 갈까?\n도윤: 대화도 같이 남기면 더 우리답겠지.',
              estimatedPageCount: 1,
            },
          ],
          pagePlan: [
            {
              kind: 'divider',
              chapterNum: '01',
              seasonTitle: '창가 자리 이야기',
              year: '2025',
              estimatedPageCount: 1,
            },
            {
              kind: 'content',
              suggestedContentTemplate: 'diary-long-text',
              contentDate: '3.14',
              contentTitle: '창가 자리 이야기',
              contentBody:
                '민아: 내일 카페 먼저 갈까?\n도윤: 대화도 같이 남기면 더 우리답겠지.',
              estimatedPageCount: 1,
            },
            {
              kind: 'publish',
              title: '민아와 도윤의 기록',
              publishDate: '2025년 3월 14일',
              author: '민아 · 도윤',
              hashtags: '#우리의대화책 #sweetbook',
              publisher: '(주)스위트북',
              estimatedPageCount: 1,
            },
          ],
        },
        validation: {
          productCode: 'kakao-conversation-book-standard',
          productName: '카카오톡 대화책 Standard',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          bookSpecName: 'A4 소프트커버 포토북',
          estimatedPageCount: 3,
          minimumPageCount: 24,
          missingPageCount: 21,
          canStartBookCreation: false,
          reasonCode: 'insufficient-pages',
          message:
            '현재 예상 3페이지로 계산되어 최소 24페이지가 필요합니다. 대화를 더 추가해 주세요.',
        },
      }),
    };
    kakaoExportParserService = {
      parse: jest.fn().mockReturnValue({
        provider: 'kakao',
        format: 'csv',
        metadata: {
          conversationTitle: null,
          exportedAt: null,
        },
        messages: [
          {
            id: 'csv-1',
            speaker: '민아',
            sentAt: '2025-03-14T18:02:11+09:00',
            text: '내일 카페 먼저 갈까?',
            kind: 'text',
            source: { format: 'csv', row: 2 },
          },
          {
            id: 'csv-2',
            speaker: '도윤',
            sentAt: '2025-03-15T09:12:08+09:00',
            text: '대화도 같이 남기면 더 우리답겠지.',
            kind: 'photo',
            source: { format: 'csv', row: 3 },
          },
        ],
      }),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: AppService,
          useValue: appService,
        },
        {
          provide: ConversationPlannerRuntimeService,
          useValue: conversationPlannerRuntimeService,
        },
        {
          provide: KakaoExportParserService,
          useValue: kakaoExportParserService,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return the service index payload', () => {
      expect(appController.getIndex()).toEqual({
        service: 'our-conversation-book-api',
        status: 'ready',
        health: '/api/health',
        customerAccess: {
          memberRegister: '/api/auth/register',
          memberLogin: '/api/auth/login',
          memberRefresh: '/api/auth/refresh',
          memberLogout: '/api/auth/logout',
          guestOrderLookup: '/api/orders/lookup',
          memberSession: '/api/auth/me',
          memberOrders: '/api/account/orders',
        },
      });
    });

    it('should return health details from the service', async () => {
      await expect(appController.getHealth()).resolves.toEqual({
        service: 'our-conversation-book-api',
        status: 'ok',
        database: 'connected',
        modes: {
          ai: 'auto',
          bookprint: 'auto',
        },
        time: '2026-04-05T00:00:00.000Z',
      });
    });

    it('should return parser-backed upload preview for Kakao exports', async () => {
      await expect(
        appController.getKakaoUploadPreview({
          fileName: 'macos-export.csv',
          content: 'Date,User,Message',
        }),
      ).resolves.toMatchObject({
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
          format: 'csv',
          metadata: {
            conversationTitle: null,
            exportedAt: null,
          },
          participantNames: ['민아', '도윤'],
          messageCount: 2,
          kindCounts: {
            text: 1,
            photo: 1,
            file: 0,
          },
          dateRange: {
            start: '2025-03-14',
            end: '2025-03-15',
          },
          episodes: [
            {
              episodeDate: '2025-03-14',
              messageCount: 2,
              estimatedPageCount: 2,
            },
          ],
        },
        assemblyDraft: {
          suggestedCoverTitle: '민아와 도윤의 기록',
          suggestedDateRange: '2025.03.14 -\n2025.03.15',
          suggestedHeroPhotoLabel: '1장의 사진 중 대표 장면',
          suggestedContentTemplate: 'diary-long-text',
          suggestedContentDate: '3.14',
          suggestedContentTitle: '창가 자리 이야기',
          suggestedContentBody:
            '민아: 내일 카페 먼저 갈까?\n도윤: 대화도 같이 남기면 더 우리답겠지.',
          suggestedFinalizationNote:
            'CSV 업로드에서 2개 메시지와 2명의 화자를 확인했습니다. scene 1개 기준으로 cover/date/content 초깃값을 정리했습니다.',
          txtPreview: '내일 카페 먼저 갈까?',
          episodesPreview: [
            {
              episodeDate: '2025-03-14',
              title: '창가 자리 이야기',
              body: '민아: 내일 카페 먼저 갈까?\n도윤: 대화도 같이 남기면 더 우리답겠지.',
              messageCount: 2,
              photoMessageCount: 1,
              estimatedPageCount: 1,
            },
          ],
          contentPlan: [
            {
              episodeDate: '2025-03-14',
              suggestedContentTemplate: 'diary-long-text',
              contentDate: '3.14',
              contentTitle: '창가 자리 이야기',
              contentBody:
                '민아: 내일 카페 먼저 갈까?\n도윤: 대화도 같이 남기면 더 우리답겠지.',
              estimatedPageCount: 1,
            },
          ],
          pagePlan: [
            {
              kind: 'divider',
              chapterNum: '01',
              seasonTitle: '창가 자리 이야기',
              year: '2025',
              estimatedPageCount: 1,
            },
            {
              kind: 'content',
              suggestedContentTemplate: 'diary-long-text',
              contentDate: '3.14',
              contentTitle: '창가 자리 이야기',
              contentBody:
                '민아: 내일 카페 먼저 갈까?\n도윤: 대화도 같이 남기면 더 우리답겠지.',
              estimatedPageCount: 1,
            },
            {
              kind: 'publish',
              title: '민아와 도윤의 기록',
              publishDate: '2025년 3월 14일',
              author: '민아 · 도윤',
              hashtags: '#우리의대화책 #sweetbook',
              publisher: '(주)스위트북',
              estimatedPageCount: 1,
            },
          ],
        },
        validation: {
          productCode: 'kakao-conversation-book-standard',
          productName: '카카오톡 대화책 Standard',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          bookSpecName: 'A4 소프트커버 포토북',
          estimatedPageCount: 3,
          minimumPageCount: 24,
          missingPageCount: 21,
          canStartBookCreation: false,
          reasonCode: 'insufficient-pages',
          message:
            '현재 예상 3페이지로 계산되어 최소 24페이지가 필요합니다. 대화를 더 추가해 주세요.',
        },
      });
    });
  });
});
