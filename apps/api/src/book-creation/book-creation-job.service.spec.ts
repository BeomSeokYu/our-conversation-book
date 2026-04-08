import { BookCreationJobService } from './book-creation-job.service';
import { BookPrintRuntimeService } from '../bookprint/bookprint-runtime.service';
import { ConversationPlannerRuntimeService } from '../conversation-planner/conversation-planner-runtime.service';
import { CustomerAccessService } from '../customer/customer-access.service';
import { KakaoExportParserService } from '../kakao-import/kakao-export-parser.service';
import { KakaoRawSourceService } from '../kakao-import/kakao-raw-source.service';
import type { BookPrintClient } from '../bookprint/bookprint.types';
import { PrismaService } from '../prisma/prisma.service';

type StoredDraftRecord = {
  id: string;
  title: string;
  summary: string | null;
  sourceType: string;
  sourceFileName: string | null;
  format: string | null;
  rawSourceId: string | null;
  status: string;
  phase: string;
  progress: number;
  productCode: string | null;
  productName: string | null;
  previewPayload: unknown;
  resultPayload: unknown;
  customerId: string | null;
  guestSessionId: string | null;
  bookUid: string | null;
  pageCount: number | null;
  minimumPageCount: number | null;
  canOrder: boolean | null;
  lockedAt: Date | null;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe('BookCreationJobService', () => {
  it('creates a processing job and eventually marks it ready', async () => {
    const client: jest.Mocked<BookPrintClient> = {
      createBook: jest.fn().mockResolvedValue({
        implementation: 'demo',
        draftId: 'job',
        bookUid: 'demo-book-creation-001',
        title: '민아와 도윤의 기록',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
        specProfileUid: null,
        externalRef: null,
      }),
      upsertCover: jest.fn().mockResolvedValue({
        implementation: 'demo',
        bookUid: 'demo-book-creation-001',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
        theme: '일기장B',
        templateUid: '4QNiQs0CmBNZ',
        result: 'inserted',
      }),
      uploadPhoto: jest.fn().mockResolvedValue({
        implementation: 'demo',
        bookUid: 'demo-book-creation-001',
        fileName: 'photo.png',
        originalName: 'photo.png',
        size: 10,
        mimeType: 'image/png',
        uploadedAt: '2026-04-07T00:00:00.000Z',
        isDuplicate: false,
        hash: 'hash',
      }),
      appendContent: jest
        .fn()
        .mockResolvedValueOnce({
          implementation: 'demo',
          bookUid: 'demo-book-creation-001',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          theme: '일기장B',
          templateUid: '6Kl8dkYEWUe5',
          templateKind: 'divider',
          breakBefore: 'page',
          result: 'inserted',
          pageNum: 1,
          pageSide: 'right',
          pageCount: 1,
        })
        .mockResolvedValue({
          implementation: 'demo',
          bookUid: 'demo-book-creation-001',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          theme: '일기장B',
          templateUid: '58edh76I0rYa',
          templateKind: 'content',
          breakBefore: 'page',
          result: 'inserted',
          pageNum: 12,
          pageSide: 'left',
          pageCount: 24,
        }),
      finalizeBook: jest.fn().mockResolvedValue({
        implementation: 'demo',
        bookUid: 'demo-book-creation-001',
        result: '페이지를 추가하지 않고 완료',
        pageCount: 24,
        finalizedAt: '2026-04-07T00:00:00.000Z',
      }),
      createEstimate: jest.fn(),
      createOrder: jest.fn(),
    };
    const runtime = {
      getClient: jest.fn().mockReturnValue(client),
    } as unknown as BookPrintRuntimeService;
    const parser = {
      parse: jest.fn().mockReturnValue({
        provider: 'kakao',
        format: 'txt',
        metadata: {
          conversationTitle: '민아 님과 카카오톡 대화',
          exportedAt: null,
        },
        messages: [
          {
            id: 'msg-01',
            speaker: '민아',
            sentAt: '2025-03-14T18:02:00+09:00',
            text: '내일 카페 먼저 갈까?',
            kind: 'text',
            source: { format: 'txt', line: 5 },
          },
        ],
      }),
    } as unknown as KakaoExportParserService;
    const planner = {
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
          format: 'txt',
          participantNames: ['민아', '도윤'],
          messageCount: 1,
          kindCounts: {
            text: 1,
            photo: 0,
            file: 0,
          },
          dateRange: {
            start: '2025-03-14',
            end: '2025-03-14',
          },
          episodes: [
            {
              episodeDate: '2025-03-14',
              messageCount: 1,
              photoMessageCount: 0,
              estimatedPageCount: 1,
            },
          ],
        },
        assemblyDraft: {
          suggestedCoverTitle: '민아와 도윤의 기록',
          suggestedDateRange: '2025.03.14 -\n2025.03.14',
          suggestedHeroPhotoLabel: '민아의 대표 장면',
          suggestedContentTemplate: 'diary-long-text',
          suggestedContentDate: '3.14',
          suggestedContentTitle: '창가 자리 이야기',
          suggestedContentBody:
            '민아: 내일 카페 먼저 갈까?\n도윤: 좋아. 창가 자리 있으면 거기 앉자.',
          suggestedFinalizationNote:
            'scene 1개 기준으로 cover/date/content 초깃값을 정리했습니다.',
          txtPreview: '내일 카페 먼저 갈까?',
          episodesPreview: [
            {
              episodeDate: '2025-03-14',
              title: '창가 자리 이야기',
              body: '민아: 내일 카페 먼저 갈까?\n도윤: 좋아. 창가 자리 있으면 거기 앉자.',
              messageCount: 1,
              photoMessageCount: 0,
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
                '민아: 내일 카페 먼저 갈까?\n도윤: 좋아. 창가 자리 있으면 거기 앉자.',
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
                '민아: 내일 카페 먼저 갈까?\n도윤: 좋아. 창가 자리 있으면 거기 앉자.',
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
          message: '현재 예상 3페이지입니다.',
        },
      }),
    } as unknown as ConversationPlannerRuntimeService;
    const rawSource = {
      ingestRawSource: jest.fn().mockResolvedValue({
        rawSource: { id: 'raw-source-001' },
      }),
    } as unknown as KakaoRawSourceService;
    const draftStore = new Map<string, StoredDraftRecord>();
    const customerAccess = {
      requireMemberCustomerId: jest
        .fn()
        .mockRejectedValue(new Error('member access token required')),
    } as unknown as CustomerAccessService;
    const prisma = {
      guestSession: {
        upsert: jest.fn().mockResolvedValue({ id: 'guest-session-001' }),
      },
      draft: {
        create: jest
          .fn()
          .mockImplementation(
            ({
              data,
            }: {
              data: Omit<StoredDraftRecord, 'createdAt' | 'updatedAt'>;
            }) => {
              const record: StoredDraftRecord = {
                ...data,
                createdAt: new Date(),
                updatedAt: new Date(),
              };
              draftStore.set(data.id, record);
              return Promise.resolve(record);
            },
          ),
        findUnique: jest
          .fn()
          .mockImplementation(({ where }: { where: { id: string } }) => {
            const record = draftStore.get(where.id);

            if (!record) {
              return Promise.resolve(null);
            }

            return Promise.resolve({
              ...record,
              updatedAt: new Date(),
            });
          }),
        findMany: jest
          .fn()
          .mockImplementation(() => Promise.resolve([...draftStore.values()])),
        update: jest
          .fn()
          .mockImplementation(
            ({
              where,
              data,
            }: {
              where: { id: string };
              data: Partial<StoredDraftRecord>;
            }) => {
              const current = draftStore.get(where.id);

              if (!current) {
                throw new Error(`missing draft: ${where.id}`);
              }

              const next: StoredDraftRecord = {
                ...current,
                ...data,
                updatedAt: new Date(),
              };
              draftStore.set(where.id, next);
              return Promise.resolve(next);
            },
          ),
      },
    } as unknown as PrismaService;
    const service = new BookCreationJobService(
      runtime,
      parser,
      planner,
      rawSource,
      customerAccess,
      prisma,
    );

    const created = await service.createJob({
      fileName: 'windows-export.txt',
      content: [
        '민아 님과 카카오톡 대화',
        '저장한 날짜 : 2026-04-06 21:40:12',
        '',
        '--------------- 2025년 3월 14일 금요일 ---------------',
        '[민아] [오후 6:02] 내일 카페 먼저 갈까?',
        '[도윤] [오후 6:02] 좋아. 창가 자리 있으면 거기 앉자.',
        '[민아] [오후 6:03] 사진',
      ].join('\n'),
    });

    expect(created.status).toBe('processing');
    expect(created.preview.assemblyDraft.pagePlan.length).toBeGreaterThan(0);

    await flushMicrotasks();
    await flushMicrotasks();

    const ready = await service.getJob(created.jobId);

    expect(ready.status).toBe('ready');
    expect(ready.result?.bookUid).toBe('demo-book-creation-001');
    expect(ready.result?.pageCount).toBe(24);
    await expect(service.listJobs()).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          jobId: created.jobId,
          status: 'ready',
        }),
      ]),
    );
  });
});
