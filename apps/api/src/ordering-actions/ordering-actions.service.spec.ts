import type {
  BookPrintClient,
  BookPrintMode,
} from '../bookprint/bookprint.types';
import { BookPrintRuntimeService } from '../bookprint/bookprint-runtime.service';
import { CustomerAccessService } from '../customer/customer-access.service';
import { CustomerOrderProjectionService } from '../customer/customer-order-projection.service';
import type { CustomerOrderSummary } from '../customer/customer-order-summary';
import { PrismaService } from '../prisma/prisma.service';
import { OrderingActionsService } from './ordering-actions.service';

function createClientStub(): jest.Mocked<BookPrintClient> {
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

function createRuntimeStub(
  mode: BookPrintMode,
  client: jest.Mocked<BookPrintClient>,
) {
  return {
    resolveMode: jest.fn().mockReturnValue(mode),
    getClient: jest.fn().mockReturnValue(client),
  } as unknown as jest.Mocked<
    Pick<BookPrintRuntimeService, 'resolveMode' | 'getClient'>
  >;
}

function createProjectionStub() {
  return {
    rememberBook: jest.fn(),
    recordOrder: jest.fn(),
  } as unknown as jest.Mocked<
    Pick<CustomerOrderProjectionService, 'rememberBook' | 'recordOrder'>
  >;
}

function createCustomerAccessStub(customerId?: string) {
  return {
    requireMemberCustomerId: jest
      .fn()
      .mockImplementation((authorization?: string) => {
        if (!customerId || !authorization) {
          throw new Error('member access token required');
        }

        return Promise.resolve(customerId);
      }),
  } as unknown as jest.Mocked<
    Pick<CustomerAccessService, 'requireMemberCustomerId'>
  >;
}

function createPrismaStub() {
  return {
    guestSession: {
      upsert: jest.fn().mockResolvedValue({
        id: 'guest-session-row-1',
        browserKey: 'guest-session-demo',
      }),
    },
    draft: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'draft-demo-001',
        title: '우리의 대화책 초안',
      }),
      update: jest.fn().mockResolvedValue(undefined),
    },
    bookOrder: {
      upsert: jest.fn().mockResolvedValue(undefined),
    },
  } as unknown as jest.Mocked<
    Pick<PrismaService, 'guestSession' | 'draft' | 'bookOrder'>
  >;
}

describe('OrderingActionsService', () => {
  it('routes SweetBook assembly actions through the resolved demo adapter', async () => {
    const client = createClientStub();
    const projection = createProjectionStub();
    const mode: BookPrintMode = {
      configured: 'demo',
      effective: 'demo',
    };
    const runtime = createRuntimeStub(mode, client);
    const prisma = createPrismaStub();
    const customerAccess = createCustomerAccessStub();
    const service = new OrderingActionsService(
      runtime as unknown as BookPrintRuntimeService,
      projection as unknown as CustomerOrderProjectionService,
      customerAccess as unknown as CustomerAccessService,
      prisma as unknown as PrismaService,
    );

    client.createBook.mockResolvedValue({
      implementation: 'demo',
      draftId: 'guest-draft-001',
      bookUid: 'demo-book-001',
      title: '우리의 대화책 초안',
      bookSpecUid: 'PHOTOBOOK_A4_SC',
      specProfileUid: null,
      externalRef: 'demo-guest-draft-001',
    });
    client.upsertCover.mockResolvedValue({
      implementation: 'demo',
      bookUid: 'demo-book-001',
      bookSpecUid: 'PHOTOBOOK_A4_SC',
      theme: '일기장B',
      templateUid: '4QNiQs0CmBNZ',
      result: 'inserted',
    });
    client.uploadPhoto.mockResolvedValue({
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
    client.appendContent.mockResolvedValue({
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
    client.finalizeBook.mockResolvedValue({
      implementation: 'demo',
      bookUid: 'demo-book-001',
      result: '페이지를 추가하지 않고 완료',
      pageCount: 24,
      finalizedAt: '2026-04-07T00:00:00.000Z',
    });

    await expect(
      service.createBook({
        draftId: 'guest-draft-001',
        title: '우리의 대화책 초안',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
      }),
    ).resolves.toEqual({
      bookPrintMode: mode,
      book: {
        implementation: 'demo',
        draftId: 'guest-draft-001',
        bookUid: 'demo-book-001',
        title: '우리의 대화책 초안',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
        specProfileUid: null,
        externalRef: 'demo-guest-draft-001',
      },
    });

    await expect(
      service.upsertCover({
        bookUid: 'demo-book-001',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
        theme: '일기장B',
        templateUid: '4QNiQs0CmBNZ',
        parameters: {
          spineTitle: '우리의 대화책',
        },
      }),
    ).resolves.toEqual({
      bookPrintMode: mode,
      cover: {
        implementation: 'demo',
        bookUid: 'demo-book-001',
        bookSpecUid: 'PHOTOBOOK_A4_SC',
        theme: '일기장B',
        templateUid: '4QNiQs0CmBNZ',
        result: 'inserted',
      },
    });

    await expect(
      service.uploadPhoto({
        bookUid: 'demo-book-001',
        originalName: 'cover.png',
        mimeType: 'image/png',
        bytesBase64: Buffer.from('demo-image').toString('base64'),
      }),
    ).resolves.toEqual({
      bookPrintMode: mode,
      photo: {
        implementation: 'demo',
        bookUid: 'demo-book-001',
        fileName: 'demo-photo-001.png',
        originalName: 'cover.png',
        size: 1024,
        mimeType: 'image/png',
        uploadedAt: '2026-04-07T00:00:00.000Z',
        isDuplicate: false,
        hash: 'hash-001',
      },
    });

    await expect(
      service.appendContent({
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
      }),
    ).resolves.toEqual({
      bookPrintMode: mode,
      content: {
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
      },
    });

    await expect(
      service.finalizeBook({
        bookUid: 'demo-book-001',
      }),
    ).resolves.toEqual({
      bookPrintMode: mode,
      finalizedBook: {
        implementation: 'demo',
        bookUid: 'demo-book-001',
        result: '페이지를 추가하지 않고 완료',
        pageCount: 24,
        finalizedAt: '2026-04-07T00:00:00.000Z',
      },
    });

    expect(projection.rememberBook).toHaveBeenCalledWith({
      bookId: 'demo-book-001',
      title: '우리의 대화책 초안',
    });
    expect(runtime.getClient.mock.calls).toEqual([
      ['demo'],
      ['demo'],
      ['demo'],
      ['demo'],
      ['demo'],
    ]);
    expect(client.createEstimate.mock.calls).toHaveLength(0);
    expect(client.createOrder.mock.calls).toHaveLength(0);
  });

  it('records createOrder output so the same service can feed member retrieval', async () => {
    const client = createClientStub();
    const projection = createProjectionStub();
    const mode: BookPrintMode = {
      configured: 'live',
      effective: 'live',
    };
    const runtime = createRuntimeStub(mode, client);
    const prisma = createPrismaStub();
    const customerAccess = createCustomerAccessStub('member-demo');
    const service = new OrderingActionsService(
      runtime as unknown as BookPrintRuntimeService,
      projection as unknown as CustomerOrderProjectionService,
      customerAccess as unknown as CustomerAccessService,
      prisma as unknown as PrismaService,
    );
    const projectedSummary: CustomerOrderSummary = {
      orderUid: 'or_live_001',
      orderNumber: 'or_live_001',
      title: '우리의 대화책 초안',
      status: 'confirmed',
      createdAt: '2026-04-07T00:00:00.000Z',
      placedAt: '2026-04-07T00:00:00.000Z',
      nextStep:
        '제작이 진행 중입니다. 주문 조회에서 다음 제작 상태를 다시 확인하세요.',
    };

    client.createEstimate.mockResolvedValue({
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
    client.createOrder.mockResolvedValue({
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
          bookTitle: '우리의 대화책 초안',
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
    projection.recordOrder = jest.fn().mockReturnValue(projectedSummary);

    await expect(
      service.createEstimate({
        items: [{ bookUid: 'live-book-001', quantity: 2 }],
        shipping: {
          recipientName: '홍길동',
          recipientPhone: '010-1234-5678',
          postalCode: '06101',
          address1: '서울시 성동구 성수이로 1',
        },
      }),
    ).resolves.toEqual({
      bookPrintMode: mode,
      estimate: {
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
      },
    });

    await expect(
      service.createOrder(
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
        {
          authorization: 'Bearer access-token',
        },
      ),
    ).resolves.toEqual({
      bookPrintMode: mode,
      order: {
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
            bookTitle: '우리의 대화책 초안',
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
      },
      customerOrder: projectedSummary,
    });

    expect(runtime.getClient.mock.calls).toEqual([['live'], ['live']]);
    expect(client.createBook.mock.calls).toHaveLength(0);
    expect(client.finalizeBook.mock.calls).toHaveLength(0);
    expect(projection.recordOrder).toHaveBeenCalledWith({
      title: '우리의 대화책 초안',
      bookId: 'live-book-001',
      orderUid: 'or_live_001',
      orderNumber: 'or_live_001',
      status: 'confirmed',
      rawOrderStatusCode: 30,
      rawOrderStatusKey: undefined,
      rawOrderStatusDisplay: '제작확정',
      nextStep:
        '제작이 진행 중입니다. 주문 조회에서 다음 제작 상태를 다시 확인하세요.',
      canCancel: true,
      canPatchShipping: true,
      recipientName: '홍길동',
      recipientPhone: '010-1234-5678',
      postalCode: '06101',
      address1: '서울시 성동구 성수이로 1',
      address2: null,
      shippingMemo: null,
      customerId: 'member-demo',
      occurredAt: '2026-04-07T00:00:00.000Z',
    });
  });
});
