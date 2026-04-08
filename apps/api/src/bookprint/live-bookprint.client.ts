import { randomUUID } from 'node:crypto';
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

type SweetBookEnvelope<T> = {
  success: boolean;
  message: string;
  data: T | null;
  errors?: string[];
};

type SweetBookSuccessEnvelope<T> = Omit<SweetBookEnvelope<T>, 'data'> & {
  data: T;
};

const SWEETBOOK_LIVE_BASE_URL = 'https://api.sweetbook.com/v1';
const SWEETBOOK_SANDBOX_BASE_URL = 'https://api-sandbox.sweetbook.com/v1';
const DEFAULT_BOOKPRINT_REQUEST_TIMEOUT_MS = 30_000;

@Injectable()
export class LiveBookPrintClient implements BookPrintClient {
  async createBook(input: CreateBookInput): Promise<CreateBookResult> {
    const envelope = await this.requestJson<{ bookUid: string }>('/books', {
      method: 'POST',
      idempotencyKey:
        input.idempotencyKey ??
        input.externalRef ??
        `book-${input.draftId}-${randomUUID()}`,
      body: {
        title: input.title,
        bookSpecUid: input.bookSpecUid,
        specProfileUid: input.specProfileUid ?? undefined,
        externalRef: input.externalRef ?? undefined,
      },
    });

    return {
      implementation: 'live',
      draftId: input.draftId,
      bookUid: envelope.data.bookUid,
      title: input.title,
      bookSpecUid: input.bookSpecUid,
      specProfileUid: input.specProfileUid ?? null,
      externalRef: input.externalRef ?? null,
    };
  }

  async upsertCover(input: UpsertCoverInput): Promise<UpsertCoverResult> {
    const formData = new FormData();
    formData.set('templateUid', input.templateUid);
    formData.set('parameters', JSON.stringify(input.parameters));

    const envelope = await this.requestFormData<{
      result: 'inserted' | 'updated';
    }>(`/books/${input.bookUid}/cover`, formData);

    return {
      implementation: 'live',
      bookUid: input.bookUid,
      bookSpecUid: input.bookSpecUid,
      theme: input.theme ?? null,
      templateUid: input.templateUid,
      result: envelope.data.result,
    };
  }

  async uploadPhoto(
    input: UploadBookPhotoInput,
  ): Promise<UploadBookPhotoResult> {
    const rawBytes = Buffer.from(input.bytesBase64, 'base64');
    const formData = new FormData();
    formData.set(
      'file',
      new Blob([rawBytes], { type: input.mimeType }),
      input.originalName,
    );

    const envelope = await this.requestFormData<{
      fileName: string;
      originalName: string;
      size: number;
      mimeType: string;
      uploadedAt: string;
      isDuplicate: boolean;
      hash: string;
    }>(`/books/${input.bookUid}/photos`, formData);

    return {
      implementation: 'live',
      bookUid: input.bookUid,
      fileName: envelope.data.fileName,
      originalName: envelope.data.originalName,
      size: envelope.data.size,
      mimeType: envelope.data.mimeType,
      uploadedAt: envelope.data.uploadedAt,
      isDuplicate: envelope.data.isDuplicate,
      hash: envelope.data.hash,
    };
  }

  async appendContent(input: AppendContentInput): Promise<AppendContentResult> {
    const formData = new FormData();
    const breakBefore = input.breakBefore ?? 'page';

    formData.set('templateUid', input.templateUid);
    formData.set('parameters', JSON.stringify(input.parameters));

    const envelope = await this.requestFormData<{
      result: 'inserted' | 'updated';
      breakBefore?: AppendContentResult['breakBefore'];
      pageNum: number;
      pageSide: AppendContentResult['pageSide'];
      pageCount: number;
    }>(`/books/${input.bookUid}/contents?breakBefore=${breakBefore}`, formData);

    return {
      implementation: 'live',
      bookUid: input.bookUid,
      bookSpecUid: input.bookSpecUid,
      theme: input.theme ?? null,
      templateUid: input.templateUid,
      templateKind: input.templateKind,
      breakBefore: envelope.data.breakBefore ?? breakBefore,
      result: envelope.data.result,
      pageNum: envelope.data.pageNum,
      pageSide: envelope.data.pageSide,
      pageCount: envelope.data.pageCount,
    };
  }

  async finalizeBook(input: FinalizeBookInput): Promise<FinalizeBookResult> {
    const envelope = await this.requestWithoutBody<{
      result: string;
      pageCount: number;
      finalizedAt: string;
    }>(`/books/${input.bookUid}/finalization`, {
      method: 'POST',
    });

    return {
      implementation: 'live',
      bookUid: input.bookUid,
      result: envelope.data.result,
      pageCount: envelope.data.pageCount,
      finalizedAt: envelope.data.finalizedAt,
    };
  }

  async createEstimate(
    input: CreateEstimateInput,
  ): Promise<CreateEstimateResult> {
    const envelope = await this.requestJson<CreateEstimateResult>(
      '/orders/estimate',
      {
        method: 'POST',
        body: {
          items: input.items,
          shipping: input.shipping,
          externalRef: input.externalRef ?? undefined,
          externalUserId: input.externalUserId ?? undefined,
        },
      },
    );

    return {
      implementation: 'live',
      items: envelope.data.items,
      productAmount: envelope.data.productAmount,
      shippingFee: envelope.data.shippingFee,
      packagingFee: envelope.data.packagingFee,
      totalAmount: envelope.data.totalAmount,
      paidCreditAmount: envelope.data.paidCreditAmount,
      creditBalance: envelope.data.creditBalance,
      creditSufficient: envelope.data.creditSufficient,
      currency: envelope.data.currency,
    };
  }

  async createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
    const envelope = await this.requestJson<{
      orderUid: string;
      orderType: string;
      orderStatus: number;
      orderStatusDisplay: string;
      isTest?: boolean;
      totalProductAmount: number;
      totalShippingFee: number;
      totalPackagingFee: number;
      totalAmount: number;
      paidCreditAmount: number;
      creditBalanceAfter?: number;
      recipientName: string;
      recipientPhone: string;
      postalCode: string;
      address1: string;
      address2?: string | null;
      shippingMemo?: string | null;
      paymentMethod?: string | null;
      externalUserId?: string | null;
      batchUid?: string | null;
      orderedAt: string;
      paidAt?: string | null;
      items: CreateOrderResult['items'];
    }>('/orders', {
      method: 'POST',
      idempotencyKey:
        input.idempotencyKey ??
        input.externalRef ??
        `order-${input.items.map((item) => item.bookUid).join('-')}-${randomUUID()}`,
      body: {
        items: input.items,
        shipping: input.shipping,
        externalRef: input.externalRef ?? undefined,
        externalUserId: input.externalUserId ?? undefined,
      },
    });
    const status = getCustomerFacingOrderStatus(envelope.data.orderStatus);

    return {
      implementation: 'live',
      orderUid: envelope.data.orderUid,
      orderNumber: toCompatibilityOrderNumber(envelope.data.orderUid),
      orderType: envelope.data.orderType,
      orderStatus: envelope.data.orderStatus,
      orderStatusKey: getSweetBookOrderStatusKey(envelope.data.orderStatus),
      orderStatusDisplay: envelope.data.orderStatusDisplay,
      isTest: envelope.data.isTest ?? null,
      totalProductAmount: envelope.data.totalProductAmount,
      totalShippingFee: envelope.data.totalShippingFee,
      totalPackagingFee: envelope.data.totalPackagingFee,
      totalAmount: envelope.data.totalAmount,
      paidCreditAmount: envelope.data.paidCreditAmount,
      creditBalanceAfter: envelope.data.creditBalanceAfter ?? null,
      recipientName: envelope.data.recipientName,
      recipientPhone: envelope.data.recipientPhone,
      postalCode: envelope.data.postalCode,
      address1: envelope.data.address1,
      address2: envelope.data.address2 ?? null,
      shippingMemo: envelope.data.shippingMemo ?? null,
      paymentMethod: envelope.data.paymentMethod ?? null,
      externalUserId: envelope.data.externalUserId ?? null,
      batchUid: envelope.data.batchUid ?? null,
      orderedAt: envelope.data.orderedAt,
      paidAt: envelope.data.paidAt ?? null,
      items: envelope.data.items,
      status,
      nextStep: getCustomerFacingNextStep(envelope.data.orderStatus),
    };
  }

  async cancelOrder(input: CancelOrderInput): Promise<CancelOrderResult> {
    const envelope = await this.requestJson<{
      orderUid: string;
      orderStatus: number;
      orderStatusDisplay: string;
      cancelledAt?: string | null;
    }>(`/orders/${input.orderUid}/cancel`, {
      method: 'POST',
      body: {
        cancelReason: input.reason ?? undefined,
      },
    });

    return {
      implementation: 'live',
      orderUid: envelope.data.orderUid,
      orderStatus: envelope.data.orderStatus,
      orderStatusKey: getSweetBookOrderStatusKey(envelope.data.orderStatus),
      orderStatusDisplay: envelope.data.orderStatusDisplay,
      cancelledAt: envelope.data.cancelledAt ?? null,
    };
  }

  async updateOrderShipping(
    input: UpdateOrderShippingInput,
  ): Promise<UpdateOrderShippingResult> {
    const envelope = await this.requestJson<{ updatedAt?: string }>(
      `/orders/${input.orderUid}/shipping`,
      {
        method: 'PATCH',
        body: {
          recipientName: input.shipping.recipientName,
          recipientPhone: input.shipping.recipientPhone,
          postalCode: input.shipping.postalCode,
          address1: input.shipping.address1,
          address2: input.shipping.address2 ?? undefined,
          shippingMemo: input.shipping.memo ?? undefined,
        },
      },
    );

    return {
      implementation: 'live',
      orderUid: input.orderUid,
      updatedAt: envelope.data.updatedAt ?? new Date().toISOString(),
    };
  }

  private async requestJson<T>(
    path: string,
    input: {
      method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
      body: unknown;
      idempotencyKey?: string;
    },
  ) {
    return this.request<T>(path, {
      method: input.method,
      headers: {
        'Content-Type': 'application/json',
        ...(input.idempotencyKey
          ? { 'Idempotency-Key': input.idempotencyKey }
          : {}),
      },
      body: JSON.stringify(input.body),
    });
  }

  private async requestFormData<T>(path: string, formData: FormData) {
    return this.request<T>(path, {
      method: 'POST',
      body: formData,
    });
  }

  private async requestWithoutBody<T>(
    path: string,
    init: {
      method: 'POST' | 'DELETE';
    },
  ) {
    return this.request<T>(path, init);
  }

  private async request<T>(
    path: string,
    init: RequestInit,
  ): Promise<SweetBookSuccessEnvelope<T>> {
    const timeoutMs = this.getRequestTimeoutMs();
    let response: Response;

    try {
      response = await fetch(`${this.getBaseUrl()}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.getApiKey()}`,
          ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (this.isTimeoutError(error)) {
        throw new Error(
          `SweetBook request timed out after ${timeoutMs}ms (${path})`,
        );
      }

      throw error;
    }

    const payload = (await response.json()) as SweetBookEnvelope<T>;

    if (!response.ok || !payload.success || payload.data === null) {
      const details = payload.errors?.length
        ? `: ${payload.errors.join(', ')}`
        : '';

      throw new Error(
        `SweetBook request failed (${response.status}) ${payload.message}${details}`,
      );
    }

    return payload as SweetBookSuccessEnvelope<T>;
  }

  private getApiKey() {
    const apiKey = process.env.BOOKPRINT_API_KEY;

    if (!apiKey) {
      throw new Error('BOOKPRINT_API_KEY is required for the SweetBook client');
    }

    return apiKey;
  }

  private getBaseUrl() {
    if (process.env.BOOKPRINT_API_BASE_URL) {
      return process.env.BOOKPRINT_API_BASE_URL;
    }

    return process.env.BOOKPRINT_API_ENV === 'live'
      ? SWEETBOOK_LIVE_BASE_URL
      : SWEETBOOK_SANDBOX_BASE_URL;
  }

  private getRequestTimeoutMs() {
    const raw = process.env.BOOKPRINT_REQUEST_TIMEOUT_MS;
    const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;

    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }

    return DEFAULT_BOOKPRINT_REQUEST_TIMEOUT_MS;
  }

  private isTimeoutError(error: unknown) {
    return (
      error instanceof Error &&
      (error.name === 'TimeoutError' || error.name === 'AbortError')
    );
  }
}
