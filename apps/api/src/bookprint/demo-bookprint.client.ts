import crypto from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  AppendContentInput,
  AppendContentResult,
  BookPrintClient,
  CancelOrderInput,
  CancelOrderResult,
  CreateBookInput,
  CreateBookResult,
  CreateEstimateInput,
  CreateEstimateResult,
  CreateOrderInput,
  CreateOrderResult,
  FinalizeBookInput,
  FinalizeBookResult,
  UpdateOrderShippingInput,
  UpdateOrderShippingResult,
  UploadBookPhotoInput,
  UploadBookPhotoResult,
  UpsertCoverInput,
  UpsertCoverResult,
} from './bookprint.types';
import {
  getCustomerFacingNextStep,
  getCustomerFacingOrderStatus,
  getSweetBookOrderStatusKey,
  toCompatibilityOrderNumber,
} from './sweetbook-order-compat';

type DemoBookState = {
  draftId: string;
  title: string;
  bookSpecUid: string;
  specProfileUid: string | null;
  externalRef: string | null;
  contentCount: number;
  pageCount: number;
  coverApplied: boolean;
  finalized: boolean;
};

type DemoOrderState = {
  orderUid: string;
  orderNumber: string;
  orderStatus: number;
  orderStatusDisplay: string;
  orderedAt: string;
};

const DEMO_BOOK_SPECS: Record<
  string,
  {
    bookSpecName: string;
    pageMin: number;
    unitPrice: number;
  }
> = {
  PHOTOBOOK_A4_SC: {
    bookSpecName: 'A4 소프트커버 포토북',
    pageMin: 24,
    unitPrice: 100,
  },
  PHOTOBOOK_A5_SC: {
    bookSpecName: 'A5 소프트커버 포토북',
    pageMin: 50,
    unitPrice: 120,
  },
  SQUAREBOOK_HC: {
    bookSpecName: '고화질 스퀘어북 (하드커버)',
    pageMin: 24,
    unitPrice: 180,
  },
};

function sanitizeToken(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function getDemoBookSpec(bookSpecUid: string) {
  return (
    DEMO_BOOK_SPECS[bookSpecUid] ?? {
      bookSpecName: bookSpecUid,
      pageMin: 24,
      unitPrice: 150,
    }
  );
}

@Injectable()
export class DemoBookPrintClient implements BookPrintClient {
  private readonly books = new Map<string, DemoBookState>();
  private readonly orders = new Map<string, DemoOrderState>();

  createBook(input: CreateBookInput): Promise<CreateBookResult> {
    const bookUid = `demo-book-${sanitizeToken(input.draftId)}`;

    this.books.set(bookUid, {
      draftId: input.draftId,
      title: input.title,
      bookSpecUid: input.bookSpecUid,
      specProfileUid: input.specProfileUid ?? null,
      externalRef: input.externalRef ?? `demo-${sanitizeToken(input.draftId)}`,
      contentCount: 0,
      pageCount: 0,
      coverApplied: false,
      finalized: false,
    });

    return Promise.resolve({
      implementation: 'demo',
      draftId: input.draftId,
      bookUid,
      title: input.title,
      bookSpecUid: input.bookSpecUid,
      specProfileUid: input.specProfileUid ?? null,
      externalRef: input.externalRef ?? `demo-${sanitizeToken(input.draftId)}`,
    });
  }

  upsertCover(input: UpsertCoverInput): Promise<UpsertCoverResult> {
    const book = this.getBook(input.bookUid);
    const result: UpsertCoverResult['result'] = book.coverApplied
      ? 'updated'
      : 'inserted';

    book.coverApplied = true;

    return Promise.resolve({
      implementation: 'demo',
      bookUid: input.bookUid,
      bookSpecUid: input.bookSpecUid,
      theme: input.theme ?? null,
      templateUid: input.templateUid,
      result,
    });
  }

  uploadPhoto(input: UploadBookPhotoInput): Promise<UploadBookPhotoResult> {
    this.getBook(input.bookUid);

    const rawBytes = Buffer.from(input.bytesBase64, 'base64');
    const hash = crypto.createHash('md5').update(rawBytes).digest('hex');
    const extension = this.resolveFileExtension(
      input.originalName,
      input.mimeType,
    );
    const fileName = `demo-photo-${hash.slice(0, 12)}.${extension}`;

    return Promise.resolve({
      implementation: 'demo',
      bookUid: input.bookUid,
      fileName,
      originalName: input.originalName,
      size: rawBytes.byteLength,
      mimeType: input.mimeType,
      uploadedAt: '2026-04-07T00:00:00.000Z',
      isDuplicate: false,
      hash,
    });
  }

  appendContent(input: AppendContentInput): Promise<AppendContentResult> {
    const book = this.getBook(input.bookUid);
    const contentCount = book.contentCount + 1;
    const pageNum = Math.ceil(contentCount / 2);
    const pageSide = contentCount % 2 === 1 ? 'right' : 'left';
    const pageCount = contentCount;

    book.contentCount = contentCount;
    book.pageCount = pageCount;

    return Promise.resolve({
      implementation: 'demo',
      bookUid: input.bookUid,
      bookSpecUid: input.bookSpecUid,
      theme: input.theme ?? null,
      templateUid: input.templateUid,
      templateKind: input.templateKind,
      breakBefore: input.breakBefore ?? 'page',
      result: 'inserted',
      pageNum,
      pageSide,
      pageCount,
    });
  }

  finalizeBook(input: FinalizeBookInput): Promise<FinalizeBookResult> {
    const book = this.getBook(input.bookUid);
    const spec = getDemoBookSpec(book.bookSpecUid);

    book.finalized = true;
    book.pageCount = Math.max(book.pageCount, spec.pageMin);

    return Promise.resolve({
      implementation: 'demo',
      bookUid: input.bookUid,
      result: '페이지를 추가하지 않고 완료',
      pageCount: book.pageCount,
      finalizedAt: '2026-04-07T00:00:00.000Z',
    });
  }

  createEstimate(input: CreateEstimateInput): Promise<CreateEstimateResult> {
    const items = input.items.map((item) => {
      const book = this.getBook(item.bookUid);
      const spec = getDemoBookSpec(book.bookSpecUid);
      const pageCount = Math.max(book.pageCount, spec.pageMin);
      const unitPrice = spec.unitPrice;
      const itemAmount = unitPrice * item.quantity;

      return {
        bookUid: item.bookUid,
        bookSpecUid: book.bookSpecUid,
        pageCount,
        quantity: item.quantity,
        unitPrice,
        itemAmount,
        packagingFee: 0,
      };
    });
    const productAmount = items.reduce(
      (total, item) => total + item.itemAmount,
      0,
    );
    const shippingFee = items.length > 0 ? 3000 : 0;
    const packagingFee = 0;
    const totalAmount = productAmount + shippingFee + packagingFee;

    return Promise.resolve({
      implementation: 'demo',
      items,
      productAmount,
      shippingFee,
      packagingFee,
      totalAmount,
      paidCreditAmount: totalAmount,
      creditBalance: 0,
      creditSufficient: false,
      currency: 'KRW',
    });
  }

  async createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
    const orderedAt = '2026-04-07T00:00:00.000Z';
    const orderUid = `or_demo_${sanitizeToken(
      input.externalRef ?? input.items.map((item) => item.bookUid).join('-'),
    )}`;
    const estimate = await this.createEstimate(input);
    const items = input.items.map((item, index) => {
      const book = this.getBook(item.bookUid);
      const spec = getDemoBookSpec(book.bookSpecUid);
      const unitPrice = spec.unitPrice;

      return {
        itemUid: `oi_demo_${index + 1}`,
        bookUid: item.bookUid,
        bookTitle: book.title,
        bookSpecUid: book.bookSpecUid,
        bookSpecName: spec.bookSpecName,
        quantity: item.quantity,
        pageCount: Math.max(book.pageCount, spec.pageMin),
        unitPrice,
        itemAmount: unitPrice * item.quantity,
        itemStatus: 20,
        itemStatusDisplay: '결제완료',
      };
    });
    const status = getCustomerFacingOrderStatus(20);
    this.orders.set(orderUid, {
      orderUid,
      orderNumber: toCompatibilityOrderNumber(orderUid),
      orderStatus: 20,
      orderStatusDisplay: '결제완료',
      orderedAt,
    });

    return {
      implementation: 'demo',
      orderUid,
      orderNumber: toCompatibilityOrderNumber(orderUid),
      orderType: 'NORMAL',
      orderStatus: 20,
      orderStatusKey: getSweetBookOrderStatusKey(20),
      orderStatusDisplay: '결제완료',
      isTest: true,
      totalProductAmount: estimate.productAmount,
      totalShippingFee: estimate.shippingFee,
      totalPackagingFee: estimate.packagingFee,
      totalAmount: estimate.totalAmount,
      paidCreditAmount: estimate.paidCreditAmount,
      creditBalanceAfter: 0,
      recipientName: input.shipping.recipientName,
      recipientPhone: input.shipping.recipientPhone,
      postalCode: input.shipping.postalCode,
      address1: input.shipping.address1,
      address2: input.shipping.address2 ?? null,
      shippingMemo: input.shipping.memo ?? null,
      paymentMethod: 'CREDIT',
      externalUserId: input.externalUserId ?? null,
      batchUid: null,
      orderedAt,
      paidAt: orderedAt,
      items,
      status,
      nextStep: getCustomerFacingNextStep(20),
    };
  }

  cancelOrder(input: CancelOrderInput): Promise<CancelOrderResult> {
    const order = this.orders.get(input.orderUid);

    if (!order) {
      throw new Error(`Unknown demo order: ${input.orderUid}`);
    }

    order.orderStatus = 80;
    order.orderStatusDisplay = '주문취소';

    return Promise.resolve({
      implementation: 'demo',
      orderUid: order.orderUid,
      orderStatus: order.orderStatus,
      orderStatusKey: getSweetBookOrderStatusKey(order.orderStatus),
      orderStatusDisplay: order.orderStatusDisplay,
      cancelledAt: '2026-04-07T00:10:00.000Z',
    });
  }

  updateOrderShipping(
    input: UpdateOrderShippingInput,
  ): Promise<UpdateOrderShippingResult> {
    const order = this.orders.get(input.orderUid);

    if (!order) {
      throw new Error(`Unknown demo order: ${input.orderUid}`);
    }

    return Promise.resolve({
      implementation: 'demo',
      orderUid: order.orderUid,
      updatedAt: '2026-04-07T00:05:00.000Z',
    });
  }

  private getBook(bookUid: string) {
    const book = this.books.get(bookUid);

    if (!book) {
      throw new Error(`Unknown demo book: ${bookUid}`);
    }

    return book;
  }

  private resolveFileExtension(originalName: string, mimeType: string) {
    const fromName = originalName.split('.').pop()?.toLowerCase();

    if (fromName) {
      return fromName;
    }

    if (mimeType.includes('png')) {
      return 'png';
    }

    if (mimeType.includes('jpeg') || mimeType.includes('jpg')) {
      return 'jpg';
    }

    return 'bin';
  }
}
