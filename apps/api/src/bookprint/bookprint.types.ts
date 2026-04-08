export type BookPrintMode = {
  configured: 'auto' | 'live' | 'demo';
  effective: 'live' | 'demo';
};

export type BookPrintImplementation = 'demo' | 'live';

export type SweetBookTemplateKind = 'cover' | 'content' | 'divider' | 'publish';
export type SweetBookBreakBefore = 'page' | 'column' | 'none';
export type SweetBookPageSide = 'left' | 'right';
export type CustomerFacingOrderStatus =
  | 'processing'
  | 'confirmed'
  | 'in_production'
  | 'production_complete'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'error';

export type SweetBookOrderStatusKey =
  | 'PAID'
  | 'PDF_READY'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'PRODUCTION_COMPLETE'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'CANCELLED_REFUND'
  | 'ERROR'
  | 'UNKNOWN';
export type SweetBookParameterValue = string | string[];
export type SweetBookParameters = Record<string, SweetBookParameterValue>;

export type CreateBookInput = {
  draftId: string;
  title: string;
  bookSpecUid: string;
  specProfileUid?: string | null;
  externalRef?: string | null;
  idempotencyKey?: string;
};

export type CreateBookResult = {
  implementation: BookPrintImplementation;
  draftId: string;
  bookUid: string;
  title: string;
  bookSpecUid: string;
  specProfileUid: string | null;
  externalRef: string | null;
};

export type UpsertCoverInput = {
  bookUid: string;
  bookSpecUid: string;
  theme?: string | null;
  templateUid: string;
  parameters: SweetBookParameters;
};

export type UpsertCoverResult = {
  implementation: BookPrintImplementation;
  bookUid: string;
  bookSpecUid: string;
  theme: string | null;
  templateUid: string;
  result: 'inserted' | 'updated';
};

export type UploadBookPhotoInput = {
  bookUid: string;
  originalName: string;
  mimeType: string;
  bytesBase64: string;
};

export type UploadBookPhotoResult = {
  implementation: BookPrintImplementation;
  bookUid: string;
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  isDuplicate: boolean;
  hash: string;
};

export type AppendContentInput = {
  bookUid: string;
  bookSpecUid: string;
  theme?: string | null;
  templateUid: string;
  templateKind: Exclude<SweetBookTemplateKind, 'cover'>;
  breakBefore?: SweetBookBreakBefore;
  parameters: SweetBookParameters;
};

export type AppendContentResult = {
  implementation: BookPrintImplementation;
  bookUid: string;
  bookSpecUid: string;
  theme: string | null;
  templateUid: string;
  templateKind: Exclude<SweetBookTemplateKind, 'cover'>;
  breakBefore: SweetBookBreakBefore;
  result: 'inserted' | 'updated';
  pageNum: number;
  pageSide: SweetBookPageSide;
  pageCount: number;
};

export type FinalizeBookInput = {
  bookUid: string;
};

export type FinalizeBookResult = {
  implementation: BookPrintImplementation;
  bookUid: string;
  result: string;
  pageCount: number;
  finalizedAt: string;
};

export type OrderItemInput = {
  bookUid: string;
  quantity: number;
};

export type ShippingContactInput = {
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address1: string;
  address2?: string;
  memo?: string;
};

export type CreateEstimateInput = {
  items: OrderItemInput[];
  shipping: ShippingContactInput;
  externalRef?: string | null;
  externalUserId?: string | null;
};

export type CreateEstimateResult = {
  implementation: BookPrintImplementation;
  items: Array<{
    bookUid: string;
    bookSpecUid: string;
    pageCount: number;
    quantity: number;
    unitPrice: number;
    itemAmount: number;
    packagingFee: number;
  }>;
  productAmount: number;
  shippingFee: number;
  packagingFee: number;
  totalAmount: number;
  paidCreditAmount: number;
  creditBalance: number;
  creditSufficient: boolean;
  currency: 'KRW';
};

export type CreateOrderInput = CreateEstimateInput & {
  idempotencyKey?: string;
};

export type CancelOrderInput = {
  orderUid: string;
  reason?: string | null;
};

export type CancelOrderResult = {
  implementation: BookPrintImplementation;
  orderUid: string;
  orderStatus: number;
  orderStatusKey: SweetBookOrderStatusKey;
  orderStatusDisplay: string;
  cancelledAt: string | null;
};

export type UpdateOrderShippingInput = {
  orderUid: string;
  shipping: ShippingContactInput;
};

export type UpdateOrderShippingResult = {
  implementation: BookPrintImplementation;
  orderUid: string;
  updatedAt: string;
};

export type CreateOrderResult = {
  implementation: BookPrintImplementation;
  orderUid: string;
  // Compatibility alias until customer lookup/history move from orderNumber to orderUid.
  orderNumber: string;
  orderType: string;
  orderStatus: number;
  orderStatusKey: SweetBookOrderStatusKey;
  orderStatusDisplay: string;
  isTest: boolean | null;
  totalProductAmount: number;
  totalShippingFee: number;
  totalPackagingFee: number;
  totalAmount: number;
  paidCreditAmount: number;
  creditBalanceAfter: number | null;
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address1: string;
  address2: string | null;
  shippingMemo: string | null;
  paymentMethod: string | null;
  externalUserId: string | null;
  batchUid: string | null;
  orderedAt: string;
  paidAt: string | null;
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
  status: CustomerFacingOrderStatus;
  nextStep: string;
};

export interface BookPrintClient {
  createBook(input: CreateBookInput): Promise<CreateBookResult>;
  upsertCover(input: UpsertCoverInput): Promise<UpsertCoverResult>;
  uploadPhoto(input: UploadBookPhotoInput): Promise<UploadBookPhotoResult>;
  appendContent(input: AppendContentInput): Promise<AppendContentResult>;
  finalizeBook(input: FinalizeBookInput): Promise<FinalizeBookResult>;
  createEstimate(input: CreateEstimateInput): Promise<CreateEstimateResult>;
  createOrder(input: CreateOrderInput): Promise<CreateOrderResult>;
  cancelOrder(input: CancelOrderInput): Promise<CancelOrderResult>;
  updateOrderShipping(
    input: UpdateOrderShippingInput,
  ): Promise<UpdateOrderShippingResult>;
}
