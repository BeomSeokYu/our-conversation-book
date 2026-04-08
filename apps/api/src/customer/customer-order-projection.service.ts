import { Injectable } from '@nestjs/common';
import type { CustomerOrderSummary } from './customer-order-summary';

function pushUniqueOrder(
  orders: CustomerOrderSummary[],
  nextOrder: CustomerOrderSummary,
) {
  if (orders.some((order) => order.orderUid === nextOrder.orderUid)) {
    return orders;
  }

  orders.push(nextOrder);
  return orders;
}

@Injectable()
export class CustomerOrderProjectionService {
  private readonly bookTitles = new Map<string, string>();
  private readonly memberOrders = new Map<string, CustomerOrderSummary[]>();

  rememberBook(input: { bookId: string; title: string }) {
    this.bookTitles.set(input.bookId, input.title);
  }

  recordOrder(input: {
    title?: string;
    bookId: string;
    orderUid?: string | null;
    orderNumber: string;
    status: CustomerOrderSummary['status'];
    nextStep: string;
    rawOrderStatusCode?: number | null;
    rawOrderStatusKey?: string | null;
    rawOrderStatusDisplay?: string | null;
    canCancel?: boolean;
    canPatchShipping?: boolean;
    recipientName?: string | null;
    recipientPhone?: string | null;
    postalCode?: string | null;
    address1?: string | null;
    address2?: string | null;
    shippingMemo?: string | null;
    customerId?: string | null;
    occurredAt?: string;
  }) {
    const occurredAt = input.occurredAt ?? new Date().toISOString();
    const summary: CustomerOrderSummary = {
      orderUid: input.orderUid ?? input.orderNumber,
      orderNumber: input.orderNumber,
      title: input.title ?? this.bookTitles.get(input.bookId) ?? input.bookId,
      status: input.status,
      createdAt: occurredAt,
      placedAt: occurredAt,
      nextStep: input.nextStep,
      rawOrderStatusCode: input.rawOrderStatusCode ?? null,
      rawOrderStatusKey: input.rawOrderStatusKey ?? null,
      rawOrderStatusDisplay: input.rawOrderStatusDisplay ?? null,
      canCancel: input.canCancel ?? false,
      canPatchShipping: input.canPatchShipping ?? false,
      recipientName: input.recipientName ?? null,
      recipientPhone: input.recipientPhone ?? null,
      postalCode: input.postalCode ?? null,
      address1: input.address1 ?? null,
      address2: input.address2 ?? null,
      shippingMemo: input.shippingMemo ?? null,
      updatedAt: occurredAt,
    };

    if (input.customerId) {
      const orders = this.memberOrders.get(input.customerId) ?? [];
      this.memberOrders.set(input.customerId, pushUniqueOrder(orders, summary));
    }

    return summary;
  }

  listMemberOrders(customerId: string) {
    return [...(this.memberOrders.get(customerId) ?? [])];
  }
}
