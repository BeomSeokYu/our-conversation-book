import crypto from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { BookPrintClient } from '../bookprint/bookprint.types';
import { BookPrintRuntimeService } from '../bookprint/bookprint-runtime.service';
import {
  getCustomerFacingNextStep,
  getCustomerFacingOrderStatus,
  getOrderActionAvailability,
} from '../bookprint/sweetbook-order-compat';
import { CustomerAccessService } from '../customer/customer-access.service';
import { CustomerOrderProjectionService } from '../customer/customer-order-projection.service';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AppendContentActionBody,
  AppendContentActionResponse,
  CancelOrderActionBody,
  CancelOrderActionResponse,
  CreateBookActionBody,
  CreateBookActionResponse,
  CreateEstimateActionBody,
  CreateEstimateActionResponse,
  CreateOrderActionBody,
  CreateOrderActionResponse,
  FinalizeBookActionBody,
  FinalizeBookActionResponse,
  UpdateOrderShippingActionBody,
  UpdateOrderShippingActionResponse,
  UploadBookPhotoActionBody,
  UploadBookPhotoActionResponse,
  UpsertCoverActionBody,
  UpsertCoverActionResponse,
} from './ordering-actions.types';

@Injectable()
export class OrderingActionsService {
  constructor(
    private readonly bookPrintRuntimeService: BookPrintRuntimeService,
    private readonly customerOrderProjectionService: CustomerOrderProjectionService,
    private readonly customerAccessService: CustomerAccessService,
    private readonly prisma: PrismaService,
  ) {}

  async createBook(
    input: CreateBookActionBody,
  ): Promise<CreateBookActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    const book = await client.createBook(input);

    this.customerOrderProjectionService.rememberBook({
      bookId: book.bookUid,
      title: book.title,
    });

    return {
      bookPrintMode,
      book,
    };
  }

  async upsertCover(
    input: UpsertCoverActionBody,
  ): Promise<UpsertCoverActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    const cover = await client.upsertCover(input);

    return {
      bookPrintMode,
      cover,
    };
  }

  async uploadPhoto(
    input: UploadBookPhotoActionBody,
  ): Promise<UploadBookPhotoActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    const photo = await client.uploadPhoto(input);

    return {
      bookPrintMode,
      photo,
    };
  }

  async appendContent(
    input: AppendContentActionBody,
  ): Promise<AppendContentActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    const content = await client.appendContent(input);

    return {
      bookPrintMode,
      content,
    };
  }

  async finalizeBook(
    input: FinalizeBookActionBody,
  ): Promise<FinalizeBookActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    const finalizedBook = await client.finalizeBook(input);

    return {
      bookPrintMode,
      finalizedBook,
    };
  }

  async createEstimate(
    input: CreateEstimateActionBody,
  ): Promise<CreateEstimateActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    const estimate = await client.createEstimate(input);

    return {
      bookPrintMode,
      estimate,
    };
  }

  async createOrder(
    input: CreateOrderActionBody,
    actor: {
      authorization?: string;
    } = {},
  ): Promise<CreateOrderActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    if (!actor.authorization) {
      throw new UnauthorizedException(
        'member access token required for order creation',
      );
    }
    const customerId = await this.customerAccessService.requireMemberCustomerId(
      actor.authorization,
    );

    const order = await client.createOrder(input);
    const primaryBookUid =
      input.items[0]?.bookUid ?? order.items[0]?.bookUid ?? order.orderNumber;
    const projected = this.customerOrderProjectionService.recordOrder({
      title: this.buildOrderSummaryTitle(order),
      bookId: primaryBookUid,
      orderUid: order.orderUid,
      orderNumber: order.orderNumber,
      status: order.status,
      nextStep: order.nextStep,
      rawOrderStatusCode: order.orderStatus,
      rawOrderStatusKey: order.orderStatusKey,
      rawOrderStatusDisplay: order.orderStatusDisplay,
      canCancel: getOrderActionAvailability(order.orderStatus).canCancel,
      canPatchShipping: getOrderActionAvailability(order.orderStatus)
        .canPatchShipping,
      recipientName: order.recipientName,
      recipientPhone: order.recipientPhone,
      postalCode: order.postalCode,
      address1: order.address1,
      address2: order.address2 ?? null,
      shippingMemo: order.shippingMemo ?? null,
      customerId,
      occurredAt: order.orderedAt,
    });
    await this.persistOrderRecord({
      order,
      title: projected.title,
      customerId,
      primaryBookUid,
    });

    return {
      bookPrintMode,
      order,
      customerOrder: projected,
    };
  }

  async cancelOrder(
    input: CancelOrderActionBody,
  ): Promise<CancelOrderActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    const order = await client.cancelOrder(input);
    const rawStatusDisplay = order.orderStatusDisplay;
    const status = getCustomerFacingOrderStatus(order.orderStatus);
    const nextStep = getCustomerFacingNextStep(order.orderStatus);
    const actions = getOrderActionAvailability(order.orderStatus);

    await this.prisma.bookOrder.updateMany({
      where: {
        orderUid: input.orderUid,
      },
      data: {
        status,
        rawStatusCode: order.orderStatus,
        rawStatusKey: order.orderStatusKey,
        rawStatusDisplay,
        canCancel: actions.canCancel,
        canPatchShipping: actions.canPatchShipping,
        cancelledAt: order.cancelledAt ? new Date(order.cancelledAt) : null,
        nextStep,
      },
    });

    return {
      bookPrintMode,
      order,
    };
  }

  async updateOrderShipping(
    input: UpdateOrderShippingActionBody,
  ): Promise<UpdateOrderShippingActionResponse> {
    const { bookPrintMode, client } = this.resolveClient();
    const order = await client.updateOrderShipping(input);

    await this.prisma.bookOrder.updateMany({
      where: {
        orderUid: input.orderUid,
      },
      data: {
        recipientName: input.shipping.recipientName,
        recipientPhone: input.shipping.recipientPhone,
        postalCode: input.shipping.postalCode,
        address1: input.shipping.address1,
        address2: input.shipping.address2 ?? null,
        shippingMemo: input.shipping.memo ?? null,
      },
    });

    return {
      bookPrintMode,
      order,
    };
  }

  private resolveClient(): {
    bookPrintMode: ReturnType<BookPrintRuntimeService['resolveMode']>;
    client: BookPrintClient;
  } {
    const bookPrintMode = this.bookPrintRuntimeService.resolveMode();
    const client = this.bookPrintRuntimeService.getClient(
      bookPrintMode.effective,
    );

    return {
      bookPrintMode,
      client,
    };
  }

  private buildOrderSummaryTitle(
    order: Awaited<ReturnType<BookPrintClient['createOrder']>>,
  ) {
    const titles = order.items.map((item) => item.bookTitle).filter(Boolean);

    if (titles.length === 0) {
      return order.orderNumber;
    }

    if (titles.length === 1) {
      return titles[0];
    }

    return `${titles[0]} 외 ${titles.length - 1}권`;
  }

  private async persistOrderRecord(input: {
    order: Awaited<ReturnType<BookPrintClient['createOrder']>>;
    title: string;
    customerId: string;
    primaryBookUid: string;
  }) {
    const draft = await this.prisma.draft.findFirst({
      where: {
        bookUid: input.primaryBookUid,
      },
    });

    await this.prisma.bookOrder.upsert({
      where: {
        orderNumber: input.order.orderNumber,
      },
      create: {
        orderUid: input.order.orderUid,
        orderNumber: input.order.orderNumber,
        lookupCodeHash: null,
        status: input.order.status,
        rawStatusCode: input.order.orderStatus,
        rawStatusKey: input.order.orderStatusKey,
        rawStatusDisplay: input.order.orderStatusDisplay,
        placedAt: new Date(input.order.orderedAt),
        paidAt: input.order.paidAt ? new Date(input.order.paidAt) : null,
        nextStep: input.order.nextStep,
        totalAmount: input.order.totalAmount,
        recipientName: input.order.recipientName,
        recipientPhone: input.order.recipientPhone,
        postalCode: input.order.postalCode,
        address1: input.order.address1,
        address2: input.order.address2 ?? null,
        shippingMemo: input.order.shippingMemo ?? null,
        canCancel: getOrderActionAvailability(input.order.orderStatus)
          .canCancel,
        canPatchShipping: getOrderActionAvailability(input.order.orderStatus)
          .canPatchShipping,
        draftId: draft?.id,
        customerId: input.customerId,
        guestSessionId: null,
      },
      update: {
        orderUid: input.order.orderUid,
        lookupCodeHash: null,
        status: input.order.status,
        rawStatusCode: input.order.orderStatus,
        rawStatusKey: input.order.orderStatusKey,
        rawStatusDisplay: input.order.orderStatusDisplay,
        placedAt: new Date(input.order.orderedAt),
        paidAt: input.order.paidAt ? new Date(input.order.paidAt) : null,
        nextStep: input.order.nextStep,
        totalAmount: input.order.totalAmount,
        recipientName: input.order.recipientName,
        recipientPhone: input.order.recipientPhone,
        postalCode: input.order.postalCode,
        address1: input.order.address1,
        address2: input.order.address2 ?? null,
        shippingMemo: input.order.shippingMemo ?? null,
        canCancel: getOrderActionAvailability(input.order.orderStatus)
          .canCancel,
        canPatchShipping: getOrderActionAvailability(input.order.orderStatus)
          .canPatchShipping,
        draftId: draft?.id,
        customerId: input.customerId,
        guestSessionId: null,
      },
    });

    if (draft) {
      await this.prisma.draft.update({
        where: {
          id: draft.id,
        },
        data: {
          title: input.title,
          status: 'ready',
          canOrder: true,
        },
      });
    }
  }

  private hashSecret(value: string) {
    return crypto.createHash('sha256').update(value).digest('hex');
  }
}
