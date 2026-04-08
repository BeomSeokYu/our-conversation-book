export type CustomerOrderSummary = {
  orderUid: string;
  orderNumber: string;
  title: string;
  status:
    | 'processing'
    | 'confirmed'
    | 'in_production'
    | 'production_complete'
    | 'shipped'
    | 'delivered'
    | 'cancelled'
    | 'error';
  createdAt: string;
  placedAt: string;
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
  trackingNumber?: string | null;
  trackingCarrier?: string | null;
  updatedAt?: string | null;
};

export function serializeCustomerOrderSummary(
  order: CustomerOrderSummary,
): CustomerOrderSummary {
  return {
    orderUid: order.orderUid,
    orderNumber: order.orderNumber,
    title: order.title,
    status: order.status,
    createdAt: order.createdAt,
    placedAt: order.placedAt,
    nextStep: order.nextStep,
    rawOrderStatusCode: order.rawOrderStatusCode ?? null,
    rawOrderStatusKey: order.rawOrderStatusKey ?? null,
    rawOrderStatusDisplay: order.rawOrderStatusDisplay ?? null,
    canCancel: order.canCancel ?? false,
    canPatchShipping: order.canPatchShipping ?? false,
    recipientName: order.recipientName ?? null,
    recipientPhone: order.recipientPhone ?? null,
    postalCode: order.postalCode ?? null,
    address1: order.address1 ?? null,
    address2: order.address2 ?? null,
    shippingMemo: order.shippingMemo ?? null,
    trackingNumber: order.trackingNumber ?? null,
    trackingCarrier: order.trackingCarrier ?? null,
    updatedAt: order.updatedAt ?? null,
  };
}
