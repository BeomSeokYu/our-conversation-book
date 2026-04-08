// Raw SweetBook HTTP contracts captured from the official docs sweep on 2026-04-07.
// Docs version observed: v1.0.2 (2026-04-03).
// These types are for external API reference. Our internal app contract lives in bookprint.types.ts.

export type SweetBookSuccessEnvelope<T> = {
  success: true;
  message: string;
  data: T;
};

export type SweetBookFieldError = {
  field: string;
  message: string;
};

export type SweetBookErrorEnvelope = {
  success: false;
  message: string;
  data: null;
  errors?: string[];
  fieldErrors?: SweetBookFieldError[];
};

export type SweetBookEnvelope<T> =
  | SweetBookSuccessEnvelope<T>
  | SweetBookErrorEnvelope;

export type SweetBookPagination = {
  total: number;
  limit: number;
  offset: number;
  hasNext?: boolean;
};

export type SweetBookTemplateKind = 'cover' | 'content' | 'divider' | 'publish';
export type SweetBookBreakBefore = 'page' | 'column' | 'none';
export type SweetBookWebhookDeliveryStatus =
  | 'PENDING'
  | 'SUCCESS'
  | 'FAILED'
  | 'EXHAUSTED';

export type SweetBookBookListStatus = 0 | 2 | 9;
export type SweetBookPdfStatus = 1 | 2 | 9;
export type SweetBookOrderStatusCode =
  | 20
  | 25
  | 30
  | 40
  | 45
  | 50
  | 60
  | 70
  | 80
  | 81
  | 90;

export type SweetBookOrderStatusKey =
  | 'PAID'
  | 'PDF_READY'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'COMPLETED'
  | 'PRODUCTION_COMPLETE'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'CANCELLED_REFUND'
  | 'ERROR';

export type SweetBookBookListQuery = {
  bookUid?: string;
  limit?: number;
  offset?: number;
  pdfStatusIn?: string;
  createdFrom?: string;
  createdTo?: string;
};

export type SweetBookBookListItem = {
  bookUid: string;
  title: string;
  bookSpecUid: string;
  status: SweetBookBookListStatus;
  pdfStatus: SweetBookPdfStatus;
  pdfRequestedAt: string | null;
  createdAt: string;
  externalRef: string | null;
};

export type SweetBookBookListResponse = SweetBookSuccessEnvelope<{
  books: SweetBookBookListItem[];
  total: number;
  limit: number;
  offset: number;
}>;

// Note: guides/books documents GET /books/{bookUid}, while api/books emphasizes GET /books with bookUid filter.
export type SweetBookBookDetail = {
  bookUid: string;
  title: string;
  bookSpecUid: string;
  externalRef: string | null;
  pageCount: number;
  status: string | number;
  creationType?: string;
  createdAt: string;
};

export type SweetBookBookDetailResponse =
  SweetBookSuccessEnvelope<SweetBookBookDetail>;

export type SweetBookCreateBookRequest = {
  title: string;
  bookSpecUid: string;
  specProfileUid?: string;
  externalRef?: string;
  // guides/books mentions this, api/books does not.
  bookAuthor?: string;
};

export type SweetBookCreateBookResponse = SweetBookSuccessEnvelope<{
  bookUid: string;
}>;

export type SweetBookCoverRequest = {
  templateUid: string;
  parameters?: Record<string, string | string[]>;
  // Multipart file field names must match parameter variable names for upload bindings.
};

export type SweetBookCoverResponse = SweetBookSuccessEnvelope<{
  result: 'inserted' | 'updated';
}>;

export type SweetBookUploadedPhoto = {
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  isDuplicate?: boolean;
  hash: string;
};

export type SweetBookUploadPhotoResponse =
  SweetBookSuccessEnvelope<SweetBookUploadedPhoto>;

export type SweetBookPhotoListResponse = SweetBookSuccessEnvelope<{
  photos: SweetBookUploadedPhoto[];
  totalCount: number;
}>;

export type SweetBookContentRequest = {
  templateUid: string;
  parameters?: Record<string, string | string[]>;
  breakBefore?: SweetBookBreakBefore;
};

export type SweetBookContentResponse = SweetBookSuccessEnvelope<{
  result: 'inserted' | 'updated';
  breakBefore: SweetBookBreakBefore;
  pageNum: number;
  pageSide: 'left' | 'right';
  pageCount: number;
}>;

export type SweetBookResetContentsResponse = SweetBookSuccessEnvelope<{
  deletedPages: number;
  message: string;
}>;

export type SweetBookFinalizeResponse = SweetBookSuccessEnvelope<{
  result: string;
  pageCount: number;
  finalizedAt: string;
}>;

export type SweetBookDeleteBookResponse = SweetBookSuccessEnvelope<{
  bookUid: string;
  status: string | number;
}>;

export type SweetBookOrderListQuery = {
  limit?: number;
  offset?: number;
  status?: SweetBookOrderStatusCode;
  from?: string;
  to?: string;
};

export type SweetBookOrderListItem = {
  orderUid: string;
  orderStatus: SweetBookOrderStatusCode;
  orderStatusDisplay: string;
  totalAmount: number;
  orderedAt: string;
};

export type SweetBookOrderListResponse = SweetBookSuccessEnvelope<{
  total: number;
  limit: number;
  offset: number;
  hasNext: boolean;
  items: SweetBookOrderListItem[];
}>;

export type SweetBookOrderItemInput = {
  bookUid: string;
  quantity: number;
};

export type SweetBookShippingInput = {
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address1: string;
  address2?: string;
  memo?: string;
};

export type SweetBookEstimateRequest = {
  items: SweetBookOrderItemInput[];
  shipping?: SweetBookShippingInput;
  externalRef?: string;
  externalUserId?: string;
};

export type SweetBookEstimateItem = {
  bookUid: string;
  bookSpecUid: string;
  pageCount: number;
  quantity: number;
  unitPrice: number;
  itemAmount: number;
  packagingFee: number;
};

export type SweetBookEstimateResponse = SweetBookSuccessEnvelope<{
  items: SweetBookEstimateItem[];
  productAmount: number;
  shippingFee: number;
  packagingFee: number;
  totalAmount: number;
  paidCreditAmount: number;
  creditBalance: number;
  creditSufficient: boolean;
  currency: 'KRW';
}>;

export type SweetBookCreateOrderRequest = {
  items: SweetBookOrderItemInput[];
  shipping: SweetBookShippingInput;
  externalRef?: string;
  externalUserId?: string;
};

export type SweetBookCreatedOrderItem = {
  itemUid: string;
  bookUid: string;
  bookTitle: string;
  bookSpecUid?: string;
  bookSpecName?: string;
  quantity: number;
  pageCount?: number;
  unitPrice: number;
  itemAmount: number;
  itemStatus: SweetBookOrderStatusCode;
  itemStatusDisplay: string;
};

export type SweetBookOrderDetail = {
  orderUid: string;
  orderType: string;
  orderStatus: SweetBookOrderStatusCode;
  orderStatusDisplay: string;
  externalRef?: string | null;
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
  address2: string | null;
  shippingMemo?: string | null;
  paymentMethod?: string;
  externalUserId?: string | null;
  batchUid?: string | null;
  orderedAt: string;
  paidAt?: string | null;
  endUserAmount?: number | null;
  endUserShippingFee?: number | null;
  endUserDiscount?: number | null;
  endUserPaidAmount?: number | null;
  isTest?: boolean;
  items: SweetBookCreatedOrderItem[];
};

export type SweetBookOrderDetailResponse =
  SweetBookSuccessEnvelope<SweetBookOrderDetail>;

export type SweetBookCreateOrderResponse =
  SweetBookSuccessEnvelope<SweetBookOrderDetail>;

export type SweetBookCancelOrderRequest = {
  cancelReason: string;
};

export type SweetBookPatchShippingRequest = Partial<
  Pick<
    SweetBookShippingInput,
    'recipientName' | 'recipientPhone' | 'postalCode' | 'address1' | 'address2'
  >
> & {
  shippingMemo?: string;
};

export type SweetBookTemplateCategory = {
  code: number;
  key: string;
  displayKo: string;
  displayEn: string;
};

export type SweetBookTemplateCategoriesResponse = SweetBookSuccessEnvelope<{
  categories: SweetBookTemplateCategory[];
}>;

export type SweetBookTemplatesQuery = {
  bookSpecUid?: string;
  category?: string;
  templateKind?: SweetBookTemplateKind;
  templateName?: string;
  specProfileUid?: string;
  theme?: string;
  sort?:
    | 'name_asc'
    | 'name_desc'
    | 'created_asc'
    | 'updated_desc'
    | 'updated_asc';
  limit?: number;
  offset?: number;
};

export type SweetBookTemplateListItem = {
  templateUid: string;
  accountUid?: string;
  templateName: string;
  description: string | null;
  templateKind: SweetBookTemplateKind;
  category: string | null;
  theme: string | null;
  bookSpecUid: string;
  bookSpecName?: string;
  specProfileUid: string | null;
  isPublic: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  thumbnails?: {
    layout?: string;
    baseLayerOdd?: string;
    baseLayerEven?: string;
  };
};

export type SweetBookTemplatesListResponse = SweetBookSuccessEnvelope<{
  templates: SweetBookTemplateListItem[];
  pagination: SweetBookPagination;
}>;

export type SweetBookParameterDefinition = {
  binding: string;
  type?: string;
  required?: boolean;
  description?: string;
  label?: string;
  itemType?: string;
  minItems?: number;
};

export type SweetBookTemplateDetail = SweetBookTemplateListItem & {
  parameters?: {
    definitions: Record<string, SweetBookParameterDefinition>;
  };
  layout?: Record<string, unknown>;
  layoutRules?: Record<string, unknown>;
  baseLayer?: Record<string, unknown>;
};

export type SweetBookTemplateDetailResponse =
  SweetBookSuccessEnvelope<SweetBookTemplateDetail>;

export type SweetBookBookSpecListItem = {
  bookSpecUid: string;
  bookSpecId: number;
  ebookProductId: number | null;
  name: string;
  innerTrimWidthMm: number;
  innerTrimHeightMm: number;
  pageMin: number;
  pageMax: number;
  pageDefault: number;
  pageIncrement: number;
  coverType: string;
  bindingType: string;
  bindingEdge: string;
  priceCurrency: string;
  priceBase: number | null;
  pricePerIncrement: number | null;
  sandboxPriceBase: number | null;
  sandboxPricePerIncrement: number | null;
  paper: string | null;
  production: string | null;
  bleed: Record<string, unknown> | null;
  pdfSize: Record<string, unknown> | null;
  layoutSize: Record<string, unknown> | null;
  spineRules: Record<string, unknown> | null;
  visibility: 'PUBLIC' | 'PARTNER_ONLY' | 'HIDDEN';
  ownerAccountUid?: string | null;
};

export type SweetBookBookSpecsListResponse = SweetBookSuccessEnvelope<{
  items: SweetBookBookSpecListItem[];
}>;

export type SweetBookBookSpecDetailResponse =
  SweetBookSuccessEnvelope<SweetBookBookSpecListItem>;

export type SweetBookCreditsBalance = {
  accountUid: string;
  balance: number;
  currency: 'KRW';
  env: 'test' | 'live';
  createdAt: string;
  updatedAt: string;
};

export type SweetBookCreditsBalanceResponse =
  SweetBookSuccessEnvelope<SweetBookCreditsBalance>;

export type SweetBookCreditTransaction = {
  transactionId: string;
  accountUid: string;
  reasonCode: number;
  reasonDisplay: string;
  direction: 'credit' | 'debit';
  amount: number;
  balanceAfter: number;
  memo: string;
  isTest: boolean;
  createdAt: string;
};

export type SweetBookCreditTransactionsResponse = SweetBookSuccessEnvelope<{
  transactions: SweetBookCreditTransaction[];
  total: number;
  limit: number;
  offset: number;
}>;

export type SweetBookSandboxCreditMutationRequest = {
  amount: number;
  memo?: string;
};

export type SweetBookSandboxCreditMutationResponse = SweetBookSuccessEnvelope<{
  transactionUid: string;
  amount: number;
  balanceAfter: number;
  currency: 'KRW';
}>;

export type SweetBookWebhookEventType =
  | 'order.created'
  | 'order.cancelled'
  | 'order.restored'
  | 'production.confirmed'
  | 'production.started'
  | 'production.completed'
  | 'shipping.departed'
  | 'shipping.delivered'
  | 'webhook.exhausted';

export type SweetBookWebhookConfigRequest = {
  webhookUrl: string;
  events?: SweetBookWebhookEventType[] | null;
  description?: string;
};

export type SweetBookWebhookConfig = {
  webhookUrl: string;
  events: SweetBookWebhookEventType[] | null;
  description: string | null;
  secretKey?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type SweetBookWebhookConfigResponse =
  SweetBookSuccessEnvelope<SweetBookWebhookConfig>;

export type SweetBookWebhookDeleteResponse = SweetBookSuccessEnvelope<{
  ok: true;
}>;

export type SweetBookWebhookTestRequest = {
  eventType?: SweetBookWebhookEventType;
};

export type SweetBookWebhookTestResponse = SweetBookSuccessEnvelope<{
  deliveryUid: string;
  eventType: SweetBookWebhookEventType;
  status: SweetBookWebhookDeliveryStatus;
  responseStatus: number;
  responseBody: string;
}>;

export type SweetBookWebhookDeliveryListItem = {
  deliveryUid: string;
  eventType: SweetBookWebhookEventType;
  status: SweetBookWebhookDeliveryStatus;
  responseStatus: number | null;
  responseBody: string | null;
  createdAt: string;
  deliveredAt?: string | null;
  exhaustedAt?: string | null;
};

export type SweetBookWebhookDeliveriesResponse = SweetBookSuccessEnvelope<{
  deliveries: SweetBookWebhookDeliveryListItem[];
  total: number;
  limit: number;
  offset: number;
}>;

export type SweetBookWebhookEventBase = {
  event_uid: string;
  event_type: SweetBookWebhookEventType;
  created_at: string;
};

export type SweetBookWebhookOrderCreatedEvent = SweetBookWebhookEventBase & {
  event_type: 'order.created';
  data: {
    order_uid: string;
    order_status: SweetBookOrderStatusKey;
    total_amount: number;
    item_count: number;
    ordered_at: string;
  };
};

export type SweetBookWebhookOrderCancelledEvent = SweetBookWebhookEventBase & {
  event_type: 'order.cancelled';
  data: {
    order_uid: string;
    order_status: SweetBookOrderStatusKey;
    cancel_reason: string;
    refund_amount: number;
    cancelled_at: string;
  };
};

export type SweetBookWebhookOrderRestoredEvent = SweetBookWebhookEventBase & {
  event_type: 'order.restored';
  data: {
    order_uid: string;
    order_status: SweetBookOrderStatusKey;
    restore_reason: string;
    restored_by: string;
    restored_at: string;
    credit_deducted: number;
  };
};

export type SweetBookWebhookProductionConfirmedEvent =
  SweetBookWebhookEventBase & {
    event_type: 'production.confirmed';
    data: {
      order_uid: string;
      order_status: SweetBookOrderStatusKey;
      print_day: string;
      confirmed_at: string;
    };
  };

export type SweetBookWebhookProductionStartedEvent =
  SweetBookWebhookEventBase & {
    event_type: 'production.started';
    data: {
      order_uid: string;
      order_status: SweetBookOrderStatusKey;
      changed_at: string;
    };
  };

export type SweetBookWebhookProductionCompletedEvent =
  SweetBookWebhookEventBase & {
    event_type: 'production.completed';
    data: {
      order_uid: string;
      order_status: SweetBookOrderStatusKey;
      completed_at: string;
    };
  };

export type SweetBookWebhookShippingDepartedEvent =
  SweetBookWebhookEventBase & {
    event_type: 'shipping.departed';
    data: {
      order_uid: string;
      item_uid: string;
      tracking_number: string;
      tracking_carrier: string;
      shipped_at: string;
    };
  };

export type SweetBookWebhookShippingDeliveredEvent =
  SweetBookWebhookEventBase & {
    event_type: 'shipping.delivered';
    data: {
      order_uid: string;
      order_status: SweetBookOrderStatusKey;
      changed_at: string;
    };
  };

export type SweetBookWebhookEvent =
  | SweetBookWebhookOrderCreatedEvent
  | SweetBookWebhookOrderCancelledEvent
  | SweetBookWebhookOrderRestoredEvent
  | SweetBookWebhookProductionConfirmedEvent
  | SweetBookWebhookProductionStartedEvent
  | SweetBookWebhookProductionCompletedEvent
  | SweetBookWebhookShippingDepartedEvent
  | SweetBookWebhookShippingDeliveredEvent;
