import { resolveActorHeaders } from "./account-auth-api";
import { resolveApiBaseUrl } from "./demo-api";

export const LAST_ASSEMBLY_RUN_STORAGE_KEY = "latestSweetbookAssemblyRun";
export const LAST_PREFLIGHT_RUN_STORAGE_KEY = "latestSweetbookPreflightRun";
export const LAST_ORDER_RUN_STORAGE_KEY = "latestSweetbookOrderRun";
export const LAST_SHIPPING_PROFILE_STORAGE_KEY =
  "latestSweetbookShippingProfile";

type BookPrintMode = {
  configured: string;
  effective: string;
};

type CreateBookActionResponse = {
  bookPrintMode: BookPrintMode;
  book: {
    bookUid: string;
    title: string;
    bookSpecUid: string;
  };
};

type UploadPhotoActionResponse = {
  bookPrintMode: BookPrintMode;
  photo: {
    fileName: string;
    uploadedAt: string;
    mimeType: string;
  };
};

type UpsertCoverActionResponse = {
  bookPrintMode: BookPrintMode;
  cover: {
    templateUid: string;
    result: "inserted" | "updated";
  };
};

type AppendContentActionResponse = {
  bookPrintMode: BookPrintMode;
  content: {
    templateUid: string;
    pageNum: number;
    pageSide: "left" | "right";
    pageCount: number;
    result: "inserted" | "updated";
  };
};

type FinalizeBookActionResponse = {
  bookPrintMode: BookPrintMode;
  finalizedBook: {
    bookUid: string;
    pageCount: number;
    finalizedAt: string;
    result: string;
  };
};

type CreateEstimateActionResponse = {
  bookPrintMode: BookPrintMode;
  estimate: {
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
    currency: "KRW";
  };
};

type CreateOrderActionResponse = {
  bookPrintMode: BookPrintMode;
  order: {
    orderUid: string;
    orderNumber: string;
    status:
      | "processing"
      | "confirmed"
      | "in_production"
      | "production_complete"
      | "shipped"
      | "delivered"
      | "cancelled"
      | "error";
    rawOrderStatusCode: number;
    rawOrderStatusKey: string;
    rawOrderStatusDisplay: string;
    nextStep: string;
    canCancel: boolean;
    canPatchShipping: boolean;
    trackingNumber: string | null;
    trackingCarrier: string | null;
    totalAmount: number;
    paidCreditAmount: number;
    recipientName: string;
    recipientPhone: string;
    postalCode: string;
    address1: string;
    address2: string | null;
    shippingMemo: string | null;
    orderedAt: string;
  };
  customerOrder: {
    orderUid: string;
    orderNumber: string;
    status:
      | "processing"
      | "confirmed"
      | "in_production"
      | "production_complete"
      | "shipped"
      | "delivered"
      | "cancelled"
      | "error";
    title: string;
    createdAt: string;
    placedAt: string;
    nextStep: string;
  };
};

type CancelOrderActionResponse = {
  bookPrintMode: BookPrintMode;
  order: {
    orderUid: string;
    orderStatus: number;
    orderStatusKey: string;
    orderStatusDisplay: string;
    cancelledAt: string | null;
  };
};

type UpdateOrderShippingActionResponse = {
  bookPrintMode: BookPrintMode;
  order: {
    orderUid: string;
    updatedAt: string;
  };
};

type AssemblyActionRequestOptions = {
  path: string;
  body: Record<string, unknown>;
  includeActorHeaders?: boolean;
};

export type ShippingContact = {
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address1: string;
  address2: string;
  memo: string;
};

export type LatestAssemblyRun = {
  draftId: string;
  mode: BookPrintMode;
  bookUid: string;
  bookSpecUid: string;
  uploadedFileName: string;
  coverTemplateUid: string;
  contentTemplateUid: string;
  pageCount: number;
  pageNum: number;
  pageSide: "left" | "right";
  executedAt: string;
};

export type LatestPreflightRun = {
  draftId: string;
  bookUid: string;
  pageCount: number;
  finalizedAt: string;
  productAmount: number;
  packagingFee: number;
  totalAmount: number;
  paidCreditAmount: number;
  creditBalance: number;
  shippingFee: number;
  creditSufficient: boolean;
  currency: "KRW";
  shipping: ShippingContact;
  executedAt: string;
};

export type LatestOrderRun = {
  draftId: string;
  orderUid: string;
  orderNumber: string;
  status:
    | "processing"
    | "confirmed"
    | "in_production"
    | "production_complete"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "error";
  rawOrderStatusCode: number;
  rawOrderStatusKey: string;
  rawOrderStatusDisplay: string;
  nextStep: string;
  canCancel: boolean;
  canPatchShipping: boolean;
  trackingNumber: string | null;
  trackingCarrier: string | null;
  createdAt: string;
  totalAmount: number;
  paidCreditAmount: number;
  shipping: ShippingContact;
  executedAt: string;
};

export function defaultShippingContact(): ShippingContact {
  return {
    recipientName: "",
    recipientPhone: "",
    postalCode: "",
    address1: "",
    address2: "",
    memo: "",
  };
}

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as {
      message?: string | string[];
      errors?: string[];
      error?: string;
    };

    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      return payload.errors.join(", ");
    }

    if (Array.isArray(payload.message) && payload.message.length > 0) {
      return payload.message.join(", ");
    }

    if (typeof payload.message === "string" && payload.message.length > 0) {
      return payload.message;
    }

    if (typeof payload.error === "string" && payload.error.length > 0) {
      return payload.error;
    }
  } catch {}

  return "SweetBook action 요청에 실패했습니다.";
}

async function postAction<T>({
  path,
  body,
  includeActorHeaders = false,
}: AssemblyActionRequestOptions): Promise<T> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };

  if (includeActorHeaders) {
    Object.assign(headers, await resolveActorHeaders());
  }

  const response = await fetch(`${resolveApiBaseUrl()}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as T;
}

export async function createAssemblyBook(input: {
  draftId: string;
  title: string;
  bookSpecUid: string;
}) {
  return postAction<CreateBookActionResponse>({
    path: "/api/order-actions/books",
    body: input,
  });
}

export async function uploadAssemblyPhoto(input: {
  bookUid: string;
  originalName: string;
  mimeType: string;
  bytesBase64: string;
}) {
  return postAction<UploadPhotoActionResponse>({
    path: "/api/order-actions/books/photos",
    body: input,
  });
}

export async function upsertAssemblyCover(input: {
  bookUid: string;
  bookSpecUid: string;
  theme: string;
  templateUid: string;
  parameters: Record<string, string | string[]>;
}) {
  return postAction<UpsertCoverActionResponse>({
    path: "/api/order-actions/books/cover",
    body: input,
  });
}

export async function appendAssemblyContent(input: {
  bookUid: string;
  bookSpecUid: string;
  theme: string;
  templateUid: string;
  templateKind: "content" | "divider" | "publish";
  breakBefore: "page" | "column" | "none";
  parameters: Record<string, string | string[]>;
}) {
  return postAction<AppendContentActionResponse>({
    path: "/api/order-actions/books/contents",
    body: input,
  });
}

export async function finalizeAssemblyBook(input: { bookUid: string }) {
  return postAction<FinalizeBookActionResponse>({
    path: "/api/order-actions/books/finalize",
    body: input,
  });
}

export async function createAssemblyEstimate(input: {
  bookUid: string;
  quantity: number;
  shipping: ShippingContact;
}) {
  return postAction<CreateEstimateActionResponse>({
    path: "/api/order-actions/estimates",
    body: {
      items: [{ bookUid: input.bookUid, quantity: input.quantity }],
      shipping: input.shipping,
    },
  });
}

export async function createAssemblyOrder(input: {
  bookUid: string;
  quantity: number;
  shipping: ShippingContact;
}) {
  return postAction<CreateOrderActionResponse>({
    path: "/api/order-actions/orders",
    includeActorHeaders: true,
    body: {
      items: [{ bookUid: input.bookUid, quantity: input.quantity }],
      shipping: input.shipping,
      externalRef: `codex-order-${input.bookUid}`,
    },
  });
}

export async function cancelAssemblyOrder(input: {
  orderUid: string;
  reason?: string;
}) {
  return postAction<CancelOrderActionResponse>({
    path: "/api/order-actions/orders/cancel",
    body: {
      orderUid: input.orderUid,
      reason: input.reason ?? undefined,
    },
  });
}

export async function updateAssemblyOrderShipping(input: {
  orderUid: string;
  shipping: ShippingContact;
}) {
  return postAction<UpdateOrderShippingActionResponse>({
    path: "/api/order-actions/orders/shipping",
    body: {
      orderUid: input.orderUid,
      shipping: input.shipping,
    },
  });
}

export function storeLatestAssemblyRun(run: LatestAssemblyRun) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    LAST_ASSEMBLY_RUN_STORAGE_KEY,
    JSON.stringify(run),
  );
}

export function readLatestAssemblyRun() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(LAST_ASSEMBLY_RUN_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as LatestAssemblyRun;
  } catch {
    return null;
  }
}

export function storeLatestPreflightRun(run: LatestPreflightRun) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    LAST_PREFLIGHT_RUN_STORAGE_KEY,
    JSON.stringify(run),
  );
}

export function readLatestPreflightRun() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(LAST_PREFLIGHT_RUN_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as LatestPreflightRun;
  } catch {
    return null;
  }
}

export function storeLatestOrderRun(run: LatestOrderRun) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(LAST_ORDER_RUN_STORAGE_KEY, JSON.stringify(run));
}

export function readLatestOrderRun() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(LAST_ORDER_RUN_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as LatestOrderRun;
  } catch {
    return null;
  }
}

export function storeLatestShippingContact(shipping: ShippingContact) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    LAST_SHIPPING_PROFILE_STORAGE_KEY,
    JSON.stringify(shipping),
  );
}

export function readLatestShippingContact() {
  if (typeof window === "undefined") {
    return defaultShippingContact();
  }

  const raw = window.localStorage.getItem(LAST_SHIPPING_PROFILE_STORAGE_KEY);

  if (!raw) {
    return defaultShippingContact();
  }

  try {
    return {
      ...defaultShippingContact(),
      ...(JSON.parse(raw) as Partial<ShippingContact>),
    } satisfies ShippingContact;
  } catch {
    return defaultShippingContact();
  }
}
