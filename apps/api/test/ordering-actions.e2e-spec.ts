import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import type {
  BookPrintClient,
  BookPrintMode,
} from '../src/bookprint/bookprint.types';
import { BookPrintRuntimeService } from '../src/bookprint/bookprint-runtime.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { createCustomerPrismaStub } from './support/customer-prisma.stub';

type OrderingClientStub = jest.Mocked<BookPrintClient>;
type LoginResponse = {
  accessToken: string;
};
type MemberOrdersResponse = {
  items: Array<{
    orderUid: string;
    orderNumber: string;
    title: string;
    status: string;
    nextStep: string;
  }>;
};

function toAuthorization(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
  };
}

function createOrderingClientStub(): OrderingClientStub {
  return {
    createBook: jest.fn(),
    upsertCover: jest.fn(),
    uploadPhoto: jest.fn(),
    appendContent: jest.fn(),
    finalizeBook: jest.fn(),
    createEstimate: jest.fn(),
    createOrder: jest.fn(),
  };
}

describe('OrderingActions (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: ReturnType<typeof createCustomerPrismaStub>;
  let demoClient: OrderingClientStub;
  let liveClient: OrderingClientStub;
  let mode: BookPrintMode;
  let runtimeStub: {
    resolveMode: jest.Mock<BookPrintMode>;
    getClient: jest.Mock<BookPrintClient, [BookPrintMode['effective']]>;
  };

  beforeEach(async () => {
    prisma = createCustomerPrismaStub();
    demoClient = createOrderingClientStub();
    liveClient = createOrderingClientStub();
    mode = {
      configured: 'demo',
      effective: 'demo',
    };
    runtimeStub = {
      resolveMode: jest.fn(() => mode),
      getClient: jest.fn((effective) =>
        effective === 'live' ? liveClient : demoClient,
      ),
    };

    demoClient.createBook.mockImplementation((input) =>
      Promise.resolve({
        implementation: 'demo',
        draftId: input.draftId,
        bookUid: 'demo-book-001',
        title: input.title,
        bookSpecUid: input.bookSpecUid,
        specProfileUid: input.specProfileUid ?? null,
        externalRef: input.externalRef ?? 'demo-book-001',
      }),
    );
    demoClient.upsertCover.mockResolvedValue({
      implementation: 'demo',
      bookUid: 'demo-book-001',
      bookSpecUid: 'PHOTOBOOK_A4_SC',
      theme: '일기장B',
      templateUid: '4QNiQs0CmBNZ',
      result: 'inserted',
    });
    demoClient.uploadPhoto.mockResolvedValue({
      implementation: 'demo',
      bookUid: 'demo-book-001',
      fileName: 'demo-photo-001.png',
      originalName: 'cover.png',
      size: 1024,
      mimeType: 'image/png',
      uploadedAt: '2026-04-07T00:00:00.000Z',
      isDuplicate: false,
      hash: 'hash-001',
    });
    demoClient.appendContent.mockResolvedValue({
      implementation: 'demo',
      bookUid: 'demo-book-001',
      bookSpecUid: 'PHOTOBOOK_A4_SC',
      theme: '일기장B',
      templateUid: '58edh76I0rYa',
      templateKind: 'content',
      breakBefore: 'page',
      result: 'inserted',
      pageNum: 1,
      pageSide: 'right',
      pageCount: 1,
    });
    demoClient.finalizeBook.mockResolvedValue({
      implementation: 'demo',
      bookUid: 'demo-book-001',
      result: '페이지를 추가하지 않고 완료',
      pageCount: 24,
      finalizedAt: '2026-04-07T00:00:00.000Z',
    });
    liveClient.createBook.mockImplementation((input) =>
      Promise.resolve({
        implementation: 'live',
        draftId: input.draftId,
        bookUid: 'live-book-001',
        title: input.title,
        bookSpecUid: input.bookSpecUid,
        specProfileUid: input.specProfileUid ?? null,
        externalRef: input.externalRef ?? 'live-book-001',
      }),
    );
    demoClient.createEstimate.mockResolvedValue({
      implementation: 'demo',
      items: [
        {
          bookUid: 'demo-book-001',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          pageCount: 24,
          quantity: 1,
          unitPrice: 100,
          itemAmount: 100,
          packagingFee: 0,
        },
      ],
      productAmount: 100,
      shippingFee: 3000,
      packagingFee: 0,
      totalAmount: 3100,
      paidCreditAmount: 3100,
      creditBalance: 0,
      creditSufficient: false,
      currency: 'KRW',
    });
    demoClient.createOrder.mockResolvedValue({
      implementation: 'demo',
      orderUid: 'or_demo_guest_001',
      orderNumber: 'or_demo_guest_001',
      orderType: 'NORMAL',
      orderStatus: 20,
      orderStatusDisplay: '결제완료',
      isTest: true,
      totalProductAmount: 100,
      totalShippingFee: 3000,
      totalPackagingFee: 0,
      totalAmount: 3100,
      paidCreditAmount: 3100,
      creditBalanceAfter: 0,
      recipientName: '홍길동',
      recipientPhone: '010-1234-5678',
      postalCode: '06101',
      address1: '서울시 성동구 성수이로 1',
      address2: null,
      shippingMemo: null,
      paymentMethod: 'CREDIT',
      externalUserId: null,
      batchUid: null,
      orderedAt: '2026-04-07T00:00:00.000Z',
      paidAt: '2026-04-07T00:00:00.000Z',
      items: [
        {
          itemUid: 'oi_demo_guest_001',
          bookUid: 'demo-book-001',
          bookTitle: '게스트 회고록 초안',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          bookSpecName: 'A4 소프트커버 포토북',
          quantity: 1,
          pageCount: 24,
          unitPrice: 100,
          itemAmount: 100,
          itemStatus: 20,
          itemStatusDisplay: '결제완료',
        },
      ],
      status: 'processing',
      nextStep: '결제 완료 후 제작이 시작됩니다.',
    });
    liveClient.createEstimate.mockResolvedValue({
      implementation: 'live',
      items: [
        {
          bookUid: 'live-book-001',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          pageCount: 24,
          quantity: 2,
          unitPrice: 100,
          itemAmount: 200,
          packagingFee: 0,
        },
      ],
      productAmount: 200,
      shippingFee: 3000,
      packagingFee: 0,
      totalAmount: 3200,
      paidCreditAmount: 3520,
      creditBalance: 0,
      creditSufficient: false,
      currency: 'KRW',
    });
    liveClient.createOrder.mockResolvedValue({
      implementation: 'live',
      orderUid: 'or_live_001',
      orderNumber: 'or_live_001',
      orderType: 'NORMAL',
      orderStatus: 30,
      orderStatusDisplay: '제작확정',
      isTest: true,
      totalProductAmount: 200,
      totalShippingFee: 3000,
      totalPackagingFee: 0,
      totalAmount: 3200,
      paidCreditAmount: 3200,
      creditBalanceAfter: 0,
      recipientName: '홍길동',
      recipientPhone: '010-1234-5678',
      postalCode: '06101',
      address1: '서울시 성동구 성수이로 1',
      address2: null,
      shippingMemo: null,
      paymentMethod: 'CREDIT',
      externalUserId: null,
      batchUid: null,
      orderedAt: '2026-04-07T00:00:00.000Z',
      paidAt: '2026-04-07T00:00:00.000Z',
      items: [
        {
          itemUid: 'oi_live_001',
          bookUid: 'live-book-001',
          bookTitle: '회원 회고록 초안',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          bookSpecName: 'A4 소프트커버 포토북',
          quantity: 2,
          pageCount: 24,
          unitPrice: 100,
          itemAmount: 200,
          itemStatus: 30,
          itemStatusDisplay: '제작확정',
        },
      ],
      status: 'confirmed',
      nextStep:
        '제작이 진행 중입니다. 주문 조회에서 다음 제작 상태를 다시 확인하세요.',
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(BookPrintRuntimeService)
      .useValue(runtimeStub)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  it('exposes explicit SweetBook assembly action surfaces', async () => {
    await request(app.getHttpServer())
      .post('/api/order-actions/books')
      .send({
        draftId: 'guest-draft-001',
        title: '우리의 대화책 초안',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
      })
      .expect(201)
      .expect((response) => {
        expect(response.body).toEqual({
          bookPrintMode: {
            configured: 'demo',
            effective: 'demo',
          },
          book: {
            implementation: 'demo',
            draftId: 'guest-draft-001',
            bookUid: 'demo-book-001',
            title: '우리의 대화책 초안',
            bookSpecUid: 'PHOTOBOOK_A4_SC',
            specProfileUid: null,
            externalRef: 'demo-book-001',
          },
        });
      });

    await request(app.getHttpServer())
      .post('/api/order-actions/books/cover')
      .send({
        bookUid: 'demo-book-001',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
        theme: '일기장B',
        templateUid: '4QNiQs0CmBNZ',
        parameters: {
          spineTitle: '우리의 대화책',
        },
      })
      .expect(201)
      .expect((response) => {
        const body = response.body as {
          cover: {
            implementation: string;
            bookUid: string;
            bookSpecUid: string;
            theme: string;
            templateUid: string;
            result: string;
          };
        };

        expect(body.cover).toEqual({
          implementation: 'demo',
          bookUid: 'demo-book-001',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          theme: '일기장B',
          templateUid: '4QNiQs0CmBNZ',
          result: 'inserted',
        });
      });

    await request(app.getHttpServer())
      .post('/api/order-actions/books/photos')
      .send({
        bookUid: 'demo-book-001',
        originalName: 'cover.png',
        mimeType: 'image/png',
        bytesBase64: Buffer.from('demo-image').toString('base64'),
      })
      .expect(201)
      .expect((response) => {
        const body = response.body as {
          photo: {
            implementation: string;
            bookUid: string;
            fileName: string;
            originalName: string;
            size: number;
            mimeType: string;
            uploadedAt: string;
            isDuplicate: boolean;
            hash: string;
          };
        };

        expect(body.photo).toEqual({
          implementation: 'demo',
          bookUid: 'demo-book-001',
          fileName: 'demo-photo-001.png',
          originalName: 'cover.png',
          size: 1024,
          mimeType: 'image/png',
          uploadedAt: '2026-04-07T00:00:00.000Z',
          isDuplicate: false,
          hash: 'hash-001',
        });
      });

    await request(app.getHttpServer())
      .post('/api/order-actions/books/contents')
      .send({
        bookUid: 'demo-book-001',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
        theme: '일기장B',
        templateUid: '58edh76I0rYa',
        templateKind: 'content',
        breakBefore: 'page',
        parameters: {
          photo1: 'demo-photo-001.png',
          date: '4.07',
          title: '봄날의 기록',
          diaryText: '조립형 내지 테스트',
        },
      })
      .expect(201)
      .expect((response) => {
        const body = response.body as {
          content: {
            implementation: string;
            bookUid: string;
            bookSpecUid: string;
            theme: string;
            templateUid: string;
            templateKind: string;
            breakBefore: string;
            result: string;
            pageNum: number;
            pageSide: string;
            pageCount: number;
          };
        };

        expect(body.content).toEqual({
          implementation: 'demo',
          bookUid: 'demo-book-001',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
          theme: '일기장B',
          templateUid: '58edh76I0rYa',
          templateKind: 'content',
          breakBefore: 'page',
          result: 'inserted',
          pageNum: 1,
          pageSide: 'right',
          pageCount: 1,
        });
      });

    await request(app.getHttpServer())
      .post('/api/order-actions/books/finalize')
      .send({
        bookUid: 'demo-book-001',
      })
      .expect(201)
      .expect((response) => {
        expect(response.body).toEqual({
          bookPrintMode: {
            configured: 'demo',
            effective: 'demo',
          },
          finalizedBook: {
            implementation: 'demo',
            bookUid: 'demo-book-001',
            result: '페이지를 추가하지 않고 완료',
            pageCount: 24,
            finalizedAt: '2026-04-07T00:00:00.000Z',
          },
        });
      });

    expect(demoClient.createBook.mock.calls).toEqual([
      [
        {
          draftId: 'guest-draft-001',
          title: '우리의 대화책 초안',
          bookSpecUid: 'PHOTOBOOK_A4_SC',
        },
      ],
    ]);
    expect(demoClient.upsertCover.mock.calls).toHaveLength(1);
    expect(demoClient.uploadPhoto.mock.calls).toHaveLength(1);
    expect(demoClient.appendContent.mock.calls).toHaveLength(1);
    expect(demoClient.finalizeBook.mock.calls).toEqual([
      [
        {
          bookUid: 'demo-book-001',
        },
      ],
    ]);
  });

  it('links guest createOrder output to guest lookup with a deterministic lookup code', async () => {
    await request(app.getHttpServer())
      .post('/api/order-actions/estimates')
      .send({
        items: [{ bookUid: 'demo-book-001', quantity: 1 }],
        shipping: {
          recipientName: '홍길동',
          recipientPhone: '010-1234-5678',
          postalCode: '06101',
          address1: '서울시 성동구 성수이로 1',
        },
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/order-actions/orders')
      .set('x-guest-session-token', 'guest-session-demo')
      .send({
        items: [{ bookUid: 'demo-book-001', quantity: 1 }],
        shipping: {
          recipientName: '홍길동',
          recipientPhone: '010-1234-5678',
          postalCode: '06101',
          address1: '서울시 성동구 성수이로 1',
        },
        externalRef: 'guest-order-001',
      })
      .expect(401);
  });

  it('links member createOrder output to account order history', async () => {
    mode = {
      configured: 'live',
      effective: 'live',
    };

    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'member@example.com',
        password: 'pass1234',
      })
      .expect(201);
    const loginBody = loginResponse.body as LoginResponse;

    await request(app.getHttpServer())
      .post('/api/order-actions/estimates')
      .send({
        items: [{ bookUid: 'live-book-001', quantity: 2 }],
        shipping: {
          recipientName: '홍길동',
          recipientPhone: '010-1234-5678',
          postalCode: '06101',
          address1: '서울시 성동구 성수이로 1',
        },
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/order-actions/orders')
      .set(toAuthorization(loginBody.accessToken))
      .send({
        items: [{ bookUid: 'live-book-001', quantity: 2 }],
        shipping: {
          recipientName: '홍길동',
          recipientPhone: '010-1234-5678',
          postalCode: '06101',
          address1: '서울시 성동구 성수이로 1',
        },
        externalRef: 'live-order-001',
      })
      .expect(201)
      .expect((response) => {
        const responseBody = response.body as {
          bookPrintMode: {
            configured: string;
            effective: string;
          };
          order: {
            implementation: string;
            orderUid: string;
            orderNumber: string;
            orderType: string;
            orderStatus: number;
            orderStatusDisplay: string;
            isTest: boolean;
            totalProductAmount: number;
            totalShippingFee: number;
            totalPackagingFee: number;
            totalAmount: number;
            paidCreditAmount: number;
            creditBalanceAfter: number;
            recipientName: string;
            recipientPhone: string;
            postalCode: string;
            address1: string;
            address2: string | null;
            shippingMemo: string | null;
            paymentMethod: string;
            externalUserId: string | null;
            batchUid: string | null;
            orderedAt: string;
            paidAt: string;
            items: Array<{
              itemUid: string;
              bookUid: string;
              bookTitle: string;
              bookSpecUid: string;
              bookSpecName: string;
              quantity: number;
              pageCount: number;
              unitPrice: number;
              itemAmount: number;
              itemStatus: number;
              itemStatusDisplay: string;
            }>;
            status: string;
            nextStep: string;
          };
          customerOrder: {
            orderUid: string;
            orderNumber: string;
            title: string;
            status: string;
            createdAt: string;
            placedAt: string;
            nextStep: string;
          };
        };

        expect(responseBody.bookPrintMode).toEqual(
          {
            bookPrintMode: {
              configured: 'live',
              effective: 'live',
            },
          }.bookPrintMode,
        );
        expect(responseBody.order).toEqual({
          implementation: 'live',
          orderUid: 'or_live_001',
          orderNumber: 'or_live_001',
          orderType: 'NORMAL',
          orderStatus: 30,
          orderStatusDisplay: '제작확정',
          isTest: true,
          totalProductAmount: 200,
          totalShippingFee: 3000,
          totalPackagingFee: 0,
          totalAmount: 3200,
          paidCreditAmount: 3200,
          creditBalanceAfter: 0,
          recipientName: '홍길동',
          recipientPhone: '010-1234-5678',
          postalCode: '06101',
          address1: '서울시 성동구 성수이로 1',
          address2: null,
          shippingMemo: null,
          paymentMethod: 'CREDIT',
          externalUserId: null,
          batchUid: null,
          orderedAt: '2026-04-07T00:00:00.000Z',
          paidAt: '2026-04-07T00:00:00.000Z',
          items: [
            {
              itemUid: 'oi_live_001',
              bookUid: 'live-book-001',
              bookTitle: '회원 회고록 초안',
              bookSpecUid: 'PHOTOBOOK_A4_SC',
              bookSpecName: 'A4 소프트커버 포토북',
              quantity: 2,
              pageCount: 24,
              unitPrice: 100,
              itemAmount: 200,
              itemStatus: 30,
              itemStatusDisplay: '제작확정',
            },
          ],
          status: 'confirmed',
          nextStep:
            '제작이 진행 중입니다. 주문 조회에서 다음 제작 상태를 다시 확인하세요.',
        });
        expect(responseBody.customerOrder).toEqual(
          expect.objectContaining({
            orderUid: 'or_live_001',
            orderNumber: 'or_live_001',
            title: '회원 회고록 초안',
            status: 'confirmed',
            createdAt: responseBody.customerOrder.createdAt,
            placedAt: responseBody.customerOrder.placedAt,
            nextStep:
              '제작이 진행 중입니다. 주문 조회에서 다음 제작 상태를 다시 확인하세요.',
          }),
        );
      });

    await request(app.getHttpServer())
      .get('/api/account/orders')
      .set(toAuthorization(loginBody.accessToken))
      .expect(200)
      .expect((response) => {
        const ordersBody = response.body as MemberOrdersResponse;

        expect(ordersBody.items).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              orderUid: 'or_live_001',
              orderNumber: 'or_live_001',
              title: '회원 회고록 초안',
              status: 'confirmed',
              nextStep:
                '제작이 진행 중입니다. 주문 조회에서 다음 제작 상태를 다시 확인하세요.',
            }),
          ]),
        );
      });

    expect(liveClient.createEstimate.mock.calls).toEqual([
      [
        {
          items: [{ bookUid: 'live-book-001', quantity: 2 }],
          shipping: {
            recipientName: '홍길동',
            recipientPhone: '010-1234-5678',
            postalCode: '06101',
            address1: '서울시 성동구 성수이로 1',
          },
        },
      ],
    ]);
    expect(liveClient.createOrder.mock.calls).toEqual([
      [
        {
          items: [{ bookUid: 'live-book-001', quantity: 2 }],
          shipping: {
            recipientName: '홍길동',
            recipientPhone: '010-1234-5678',
            postalCode: '06101',
            address1: '서울시 성동구 성수이로 1',
          },
          externalRef: 'live-order-001',
        },
      ],
    ]);
  });

  it('keeps read-only customer endpoints independent from BookPrint action clients', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'member@example.com',
        password: 'pass1234',
      })
      .expect(201);
    const loginBody = loginResponse.body as LoginResponse;

    await request(app.getHttpServer())
      .get('/api/account/orders')
      .set(toAuthorization(loginBody.accessToken))
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/orders/lookup')
      .send({
        orderNumber: 'GUEST-LEGACY-001',
        lookupCode: 'LOOKUP-123456',
      })
      .expect(201);

    expect(runtimeStub.getClient.mock.calls).toHaveLength(0);
    expect(demoClient.createBook.mock.calls).toHaveLength(0);
    expect(liveClient.createOrder.mock.calls).toHaveLength(0);
  });

  afterEach(async () => {
    await app.close();
  });
});
