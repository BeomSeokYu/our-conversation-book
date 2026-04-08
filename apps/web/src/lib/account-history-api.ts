import {
  clearMemberAccessToken,
  fetchMemberApi,
  isMemberAuthRequiredError,
} from "./account-auth-api";

export type AccountOrderItem = {
  orderUid: string;
  orderNumber: string;
  title: string;
  status:
    | "processing"
    | "confirmed"
    | "in_production"
    | "production_complete"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "error";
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

class UnauthorizedHistoryError extends Error {
  constructor() {
    super("member session required");
    this.name = "UnauthorizedHistoryError";
  }
}

type ErrorPayload = {
  message?: string | string[];
  error?: string;
};

type ItemsResponse<T> = {
  items: T[];
};

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as ErrorPayload;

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

  return "회원 이력을 불러오지 못했습니다.";
}

async function fetchHistoryItems<T>(path: string) {
  try {
    const response = await fetchMemberApi(path, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(await readErrorMessage(response));
    }

    return (await response.json()) as ItemsResponse<T>;
  } catch (error) {
    if (isMemberAuthRequiredError(error)) {
      clearMemberAccessToken();
      throw new UnauthorizedHistoryError();
    }

    throw error;
  }
}

export function isUnauthorizedHistoryError(error: unknown) {
  return error instanceof UnauthorizedHistoryError;
}

export async function fetchAccountOrders() {
  return fetchHistoryItems<AccountOrderItem>("/api/account/orders");
}
