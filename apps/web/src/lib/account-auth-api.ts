import { resolveApiBaseUrl } from "./demo-api";

export const DEMO_MEMBER_EMAIL = "member@example.com";
export const DEMO_MEMBER_PASSWORD = "pass1234";
export const GUEST_SESSION_STORAGE_KEY = "guestSessionToken";

type CustomerSummary = {
  id: string;
  email: string;
  nickname: string | null;
};

type LoginResponse = {
  accessToken: string;
  expiresAt: string;
  customer: CustomerSummary;
  claimedGuestSession: boolean;
};

type RefreshResponse = {
  accessToken: string;
  expiresAt: string;
  customer: CustomerSummary;
};

export type MemberSessionResponse = {
  authenticated: boolean;
  customer: CustomerSummary;
  expiresAt: string;
};

type RegisterResponse = {
  customer: CustomerSummary;
  claimedGuestSession: boolean;
};

type LoginRequest = {
  email: string;
  password: string;
  guestSessionToken?: string | null;
};

type RegisterRequest = LoginRequest & {
  nickname: string;
};

type ErrorPayload = {
  message?: string | string[];
  error?: string;
};

let memberAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

class MemberAuthRequiredError extends Error {
  constructor() {
    super("member authentication required");
    this.name = "MemberAuthRequiredError";
  }
}

function setMemberAccessToken(accessToken: string | null) {
  if (memberAccessToken === accessToken) {
    return;
  }

  memberAccessToken = accessToken;
}

function withAuthHeaders(
  headers: HeadersInit | undefined,
  accessToken: string,
) {
  const nextHeaders = new Headers(headers);

  nextHeaders.set("Authorization", `Bearer ${accessToken}`);

  return nextHeaders;
}

async function readErrorMessage(
  response: Response,
  fallbackMessage: string,
) {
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

  return fallbackMessage;
}

async function requestJson<T>(
  path: string,
  body: Record<string, string>,
  options: {
    guestSessionToken?: string | null;
    fallbackMessage: string;
  },
) {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (options.guestSessionToken) {
    headers.set("x-guest-session-token", options.guestSessionToken);
  }

  const response = await fetch(`${resolveApiBaseUrl()}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, options.fallbackMessage),
    );
  }

  return (await response.json()) as T;
}

async function refreshMemberAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const response = await fetch(`${resolveApiBaseUrl()}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
    });

    if (response.status === 401) {
      clearMemberAccessToken();
      return null;
    }

    if (!response.ok) {
      throw new Error("세션을 갱신하지 못했습니다.");
    }

    const payload = (await response.json()) as RefreshResponse;
    storeMemberAccessToken(payload.accessToken);
    return payload.accessToken;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

async function ensureMemberAccessToken() {
  return readMemberAccessToken() ?? (await refreshMemberAccessToken());
}

function readMemberAccessToken() {
  return memberAccessToken;
}

function storeMemberAccessToken(accessToken: string) {
  setMemberAccessToken(accessToken);
}

export function clearMemberAccessToken() {
  setMemberAccessToken(null);
}

function readGuestSessionToken() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(GUEST_SESSION_STORAGE_KEY);
}

function storeGuestSessionToken(sessionToken: string) {
  window.localStorage.setItem(GUEST_SESSION_STORAGE_KEY, sessionToken);
}

function ensureGuestSessionToken() {
  const existing = readGuestSessionToken();

  if (existing) {
    return existing;
  }

  const nextToken =
    typeof window !== "undefined" &&
    typeof window.crypto?.randomUUID === "function"
      ? `guest-session-${window.crypto.randomUUID()}`
      : `guest-session-${Date.now()}`;

  storeGuestSessionToken(nextToken);
  return nextToken;
}

export function isMemberAuthRequiredError(error: unknown) {
  return error instanceof MemberAuthRequiredError;
}

export async function fetchMemberApi(path: string, init: RequestInit = {}) {
  const fallbackMessage = "회원 인증이 필요합니다.";
  let accessToken = await ensureMemberAccessToken();

  if (!accessToken) {
    throw new MemberAuthRequiredError();
  }

  let response = await fetch(`${resolveApiBaseUrl()}${path}`, {
    ...init,
    headers: withAuthHeaders(init.headers, accessToken),
    credentials: "include",
  });

  if (response.status !== 401) {
    return response;
  }

  clearMemberAccessToken();
  accessToken = await refreshMemberAccessToken();

  if (!accessToken) {
    throw new MemberAuthRequiredError();
  }

  response = await fetch(`${resolveApiBaseUrl()}${path}`, {
    ...init,
    headers: withAuthHeaders(init.headers, accessToken),
    credentials: "include",
  });

  if (response.status === 401) {
    clearMemberAccessToken();
    throw new MemberAuthRequiredError();
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, fallbackMessage));
  }

  return response;
}

export async function resolveActorHeaders() {
  const accessToken = await ensureMemberAccessToken();

  if (accessToken) {
    return {
      Authorization: `Bearer ${accessToken}`,
    };
  }

  return {
    "x-guest-session-token": readGuestSessionToken() ?? ensureGuestSessionToken(),
  };
}

export async function registerMember({
  email,
  password,
  nickname,
  guestSessionToken,
}: RegisterRequest) {
  return requestJson<RegisterResponse>(
    "/api/auth/register",
    { email, password, nickname },
    {
      guestSessionToken,
      fallbackMessage: "회원가입에 실패했습니다.",
    },
  );
}

export async function loginMember({
  email,
  password,
  guestSessionToken,
}: LoginRequest) {
  const payload = await requestJson<LoginResponse>(
    "/api/auth/login",
    { email, password },
    {
      guestSessionToken,
      fallbackMessage: "로그인에 실패했습니다.",
    },
  );

  storeMemberAccessToken(payload.accessToken);
  return payload;
}

export async function fetchMemberSession() {
  try {
    const response = await fetchMemberApi("/api/auth/me", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("회원 정보를 확인하지 못했습니다.");
    }

    return (await response.json()) as MemberSessionResponse;
  } catch (error) {
    if (isMemberAuthRequiredError(error)) {
      clearMemberAccessToken();
      return null;
    }

    throw error;
  }
}

export async function logoutMember() {
  const response = await fetch(`${resolveApiBaseUrl()}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });

  clearMemberAccessToken();

  if (!response.ok) {
    throw new Error("로그아웃에 실패했습니다.");
  }

  return (await response.json()) as { ok: boolean };
}
