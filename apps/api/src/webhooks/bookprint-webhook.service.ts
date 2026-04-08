import crypto from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { SweetBookOrderStatusKey } from '../bookprint/bookprint.types';
import type { SweetBookWebhookEventType } from '../bookprint/sweetbook-api-reference.types';
import {
  getCustomerFacingNextStep,
  getCustomerFacingOrderStatus,
  getOrderActionAvailability,
  getSweetBookOrderStatusCode,
  getSweetBookOrderStatusDisplay,
} from '../bookprint/sweetbook-order-compat';

type SweetBookWebhookPayload = {
  event_uid?: string;
  event_type?: SweetBookWebhookEventType;
  created_at?: string;
  data?: {
    order_uid?: string;
    order_status?: SweetBookOrderStatusKey;
    ordered_at?: string;
    cancelled_at?: string;
    cancel_reason?: string;
    restored_at?: string;
    confirmed_at?: string;
    changed_at?: string;
    completed_at?: string;
    shipped_at?: string;
    delivered_at?: string;
    tracking_number?: string;
    tracking_carrier?: string;
    item_uid?: string;
    book_uid?: string;
    [key: string]: unknown;
  };
  event?: string;
  orderUid?: string;
  bookUid?: string;
  status?: string;
  timestamp?: string;
  cancelledAt?: string;
  cancelReason?: string;
  shippedAt?: string;
  deliveredAt?: string;
  trackingNumber?: string;
  trackingCarrier?: string;
  [key: string]: unknown;
};

type NormalizedWebhookPayload = {
  eventType: SweetBookWebhookEventType;
  orderUid: string;
  bookUid: string | null;
  statusKey: SweetBookOrderStatusKey;
  occurredAt: string;
  cancelledAt: string | null;
  cancelReason: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  trackingNumber: string | null;
  trackingCarrier: string | null;
  rawPayload: SweetBookWebhookPayload;
};

@Injectable()
export class BookprintWebhookService {
  constructor(private readonly prisma: PrismaService) {}

  verifySignature(input: {
    rawBody?: Buffer;
    signature?: string;
    timestamp?: string;
  }) {
    const secret = process.env.BOOKPRINT_WEBHOOK_SECRET;

    if (!secret) {
      return;
    }

    if (!input.rawBody || !input.signature || !input.timestamp) {
      throw new UnauthorizedException('bookprint webhook signature missing');
    }

    const expected = `sha256=${crypto
      .createHmac('sha256', secret)
      .update(`${input.timestamp}.${input.rawBody.toString('utf8')}`)
      .digest('hex')}`;

    if (expected !== input.signature) {
      throw new UnauthorizedException('bookprint webhook signature mismatch');
    }
  }

  async handleWebhook(payload: SweetBookWebhookPayload) {
    const normalized = this.normalizePayload(payload);
    const rawStatusCode = getSweetBookOrderStatusCode(normalized.statusKey);
    const status = getCustomerFacingOrderStatus(rawStatusCode);
    const actions = getOrderActionAvailability(rawStatusCode);
    const nextStep = getCustomerFacingNextStep(rawStatusCode);
    const order =
      (await this.prisma.bookOrder.findFirst({
        where: {
          orderUid: normalized.orderUid,
        },
      })) ??
      (normalized.bookUid
        ? await this.prisma.bookOrder.findFirst({
            where: {
              draft: {
                bookUid: normalized.bookUid,
              },
            },
          })
        : null);
    const draft = normalized.bookUid
      ? await this.prisma.draft.findFirst({
          where: {
            bookUid: normalized.bookUid,
          },
        })
      : null;

    const orderNumber = order?.orderNumber ?? normalized.orderUid;

    await this.prisma.bookOrder.upsert({
      where: {
        orderNumber,
      },
      create: {
        orderUid: normalized.orderUid,
        orderNumber,
        status,
        rawStatusCode,
        rawStatusKey: normalized.statusKey,
        rawStatusDisplay: getSweetBookOrderStatusDisplay(normalized.statusKey),
        placedAt: normalized.occurredAt
          ? new Date(normalized.occurredAt)
          : null,
        nextStep,
        canCancel: actions.canCancel,
        canPatchShipping: actions.canPatchShipping,
        trackingNumber: normalized.trackingNumber,
        trackingCarrier: normalized.trackingCarrier,
        cancelledAt: normalized.cancelledAt
          ? new Date(normalized.cancelledAt)
          : null,
        cancelReason: normalized.cancelReason,
        shippedAt: normalized.shippedAt ? new Date(normalized.shippedAt) : null,
        deliveredAt: normalized.deliveredAt
          ? new Date(normalized.deliveredAt)
          : null,
        lastWebhookEvent: normalized.eventType,
        lastWebhookReceivedAt: new Date(),
        lastWebhookPayload: normalized.rawPayload as Prisma.InputJsonValue,
        draftId: draft?.id,
        customerId: order?.customerId,
        guestSessionId: order?.guestSessionId,
      },
      update: {
        orderUid: normalized.orderUid,
        status,
        rawStatusCode,
        rawStatusKey: normalized.statusKey,
        rawStatusDisplay: getSweetBookOrderStatusDisplay(normalized.statusKey),
        nextStep,
        canCancel: actions.canCancel,
        canPatchShipping: actions.canPatchShipping,
        trackingNumber: normalized.trackingNumber,
        trackingCarrier: normalized.trackingCarrier,
        cancelledAt: normalized.cancelledAt
          ? new Date(normalized.cancelledAt)
          : null,
        cancelReason: normalized.cancelReason,
        shippedAt: normalized.shippedAt ? new Date(normalized.shippedAt) : null,
        deliveredAt: normalized.deliveredAt
          ? new Date(normalized.deliveredAt)
          : null,
        lastWebhookEvent: normalized.eventType,
        lastWebhookReceivedAt: new Date(),
        lastWebhookPayload: normalized.rawPayload as Prisma.InputJsonValue,
        draftId: draft?.id ?? order?.draftId,
      },
    });

    await this.prisma.bookOrderWebhookEvent.create({
      data: {
        orderUid: normalized.orderUid,
        eventType: normalized.eventType,
        statusKey: normalized.statusKey,
        payload: normalized.rawPayload as Prisma.InputJsonValue,
      },
    });

    if (draft) {
      await this.prisma.draft.update({
        where: {
          id: draft.id,
        },
        data: {
          status: rawStatusCode >= 80 ? 'failed' : 'ready',
        },
      });
    }

    return {
      ok: true,
    };
  }

  private normalizePayload(
    payload: SweetBookWebhookPayload,
  ): NormalizedWebhookPayload {
    const eventType = this.resolveEventType(payload);
    const orderUid = payload.data?.order_uid ?? payload.orderUid ?? null;
    const statusKey =
      payload.data?.order_status ??
      this.resolveStatusKeyFromEventType(eventType, payload.status);
    const occurredAt =
      payload.data?.ordered_at ??
      payload.data?.cancelled_at ??
      payload.data?.restored_at ??
      payload.data?.confirmed_at ??
      payload.data?.changed_at ??
      payload.data?.completed_at ??
      payload.data?.shipped_at ??
      payload.data?.delivered_at ??
      payload.created_at ??
      payload.timestamp ??
      null;

    if (!orderUid || !statusKey || !occurredAt) {
      throw new UnauthorizedException('bookprint webhook payload invalid');
    }

    return {
      eventType,
      orderUid,
      bookUid: payload.data?.book_uid ?? payload.bookUid ?? null,
      statusKey,
      occurredAt,
      cancelledAt: payload.data?.cancelled_at ?? payload.cancelledAt ?? null,
      cancelReason: payload.data?.cancel_reason ?? payload.cancelReason ?? null,
      shippedAt: payload.data?.shipped_at ?? payload.shippedAt ?? null,
      deliveredAt: payload.data?.delivered_at ?? payload.deliveredAt ?? null,
      trackingNumber:
        payload.data?.tracking_number ?? payload.trackingNumber ?? null,
      trackingCarrier:
        payload.data?.tracking_carrier ?? payload.trackingCarrier ?? null,
      rawPayload: payload,
    };
  }

  private resolveEventType(payload: SweetBookWebhookPayload) {
    const eventType = payload.event_type ?? payload.event;

    if (!eventType) {
      throw new UnauthorizedException('bookprint webhook payload invalid');
    }

    return eventType as SweetBookWebhookEventType;
  }

  private resolveStatusKeyFromEventType(
    eventType: SweetBookWebhookEventType,
    fallbackStatus?: string,
  ): SweetBookOrderStatusKey | null {
    if (fallbackStatus) {
      return fallbackStatus as SweetBookOrderStatusKey;
    }

    switch (eventType) {
      case 'order.created':
      case 'order.restored':
        return 'PAID';
      case 'order.cancelled':
        return 'CANCELLED';
      case 'production.confirmed':
        return 'CONFIRMED';
      case 'production.started':
        return 'IN_PRODUCTION';
      case 'production.completed':
        return 'PRODUCTION_COMPLETE';
      case 'shipping.departed':
        return 'SHIPPED';
      case 'shipping.delivered':
        return 'DELIVERED';
      case 'webhook.exhausted':
      default:
        return null;
    }
  }
}
