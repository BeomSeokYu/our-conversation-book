import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  type CustomerOrderSummary,
  serializeCustomerOrderSummary,
} from './customer-order-summary';
import { CustomerOrderProjectionService } from './customer-order-projection.service';
import { PrismaService } from '../prisma/prisma.service';

type GuestSessionRecord = {
  browserKey: string;
  orders: CustomerOrderSummary[];
};

type GuestLookupRecord = CustomerOrderSummary & {
  lookupCodeHash: string;
};

type AccountHistory = {
  orders: CustomerOrderSummary[];
};

type AccountRecord = {
  id: string;
  email: string;
  nickname: string | null;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
};

type AuthContext = {
  userAgent?: string | null;
  ip?: string | null;
};

type AccessTokenClaims = {
  sub: string;
  exp: number;
  iat: number;
  typ: 'access';
  ver: 1;
};

type RefreshSessionRecord = {
  id: string;
  refreshTokenHash: string;
  tokenFamily: string;
  customerId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastUsedAt: Date | null;
  userAgent: string | null;
  ip: string | null;
};

type PersistedBookOrderRecord = {
  orderUid: string | null;
  orderNumber: string;
  status: string;
  createdAt: Date;
  placedAt: Date | null;
  nextStep: string | null;
  rawStatusCode: number | null;
  rawStatusKey: string | null;
  rawStatusDisplay: string | null;
  canCancel: boolean | null;
  canPatchShipping: boolean | null;
  recipientName: string | null;
  recipientPhone: string | null;
  postalCode: string | null;
  address1: string | null;
  address2: string | null;
  shippingMemo: string | null;
  trackingNumber: string | null;
  trackingCarrier: string | null;
  updatedAt: Date;
  draft: {
    title: string;
  } | null;
};

type AuthBody = {
  email?: string;
  password?: string;
  nickname?: string;
};

type LookupBody = {
  orderUid?: string;
  orderNumber?: string;
  lookupCode?: string;
};

@Injectable()
export class CustomerAccessService {
  private readonly guestSessions = new Map<string, GuestSessionRecord>();
  private readonly guestOrders = new Map<string, GuestLookupRecord>();
  private readonly histories = new Map<string, AccountHistory>();
  private readonly accounts = new Map<string, AccountRecord>();
  private readonly accountsByEmail = new Map<string, string>();
  private readonly refreshSessionsById = new Map<
    string,
    RefreshSessionRecord
  >();
  private readonly refreshSessionIdsByHash = new Map<string, string>();
  private seedPromise: Promise<void> | null = null;
  private useInMemoryMemberStore = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly customerOrderProjectionService: CustomerOrderProjectionService,
  ) {
    if (this.shouldSeedDemoGuestSessions()) {
      this.guestSessions.set('guest-session-demo', {
        browserKey: 'guest-session-demo',
        orders: [
          {
            orderUid: 'or_guest_current_001',
            orderNumber: 'GUEST-CURRENT-001',
            status: 'processing',
            title: '현재 세션 주문 샘플',
            createdAt: '2026-04-06T01:05:00.000Z',
            placedAt: '2026-04-06T01:06:00.000Z',
            nextStep:
              '회원 전환 시 현재 브라우저의 주문 이력이 계정에 연결됩니다.',
          },
        ],
      });

      this.guestSessions.set('guest-session-previous', {
        browserKey: 'guest-session-previous',
        orders: [
          {
            orderUid: 'or_guest_previous_001',
            orderNumber: 'GUEST-PREVIOUS-001',
            status: 'processing',
            title: '이전 세션 주문 샘플',
            createdAt: '2026-04-05T23:55:00.000Z',
            placedAt: '2026-04-05T23:56:00.000Z',
            nextStep:
              '이전 브라우저 세션의 주문은 현재 세션 로그인/가입으로 자동 이관되지 않습니다.',
          },
        ],
      });
    }

    this.guestOrders.set('GUEST-LEGACY-001', {
      orderUid: 'or_guest_legacy_001',
      orderNumber: 'GUEST-LEGACY-001',
      status: 'processing',
      title: '비회원 주문 샘플',
      createdAt: '2026-04-06T00:00:00.000Z',
      placedAt: '2026-04-06T00:00:00.000Z',
      nextStep: '주문번호와 조회코드로 주문 상태를 다시 확인하세요.',
      lookupCodeHash: this.hashSecret('LOOKUP-123456'),
    });
  }

  getRefreshCookieName() {
    return (
      process.env.CUSTOMER_REFRESH_COOKIE_NAME?.trim() ||
      'customer_refresh_token'
    );
  }

  getRefreshCookieOptions() {
    return {
      httpOnly: true,
      secure: this.shouldUseSecureCookies(),
      sameSite: 'lax' as const,
      path: '/api/auth',
      maxAge: this.getRefreshTokenLifetimeMs(),
    };
  }

  getExpiredRefreshCookieOptions() {
    return {
      ...this.getRefreshCookieOptions(),
      expires: new Date(0),
      maxAge: 0,
    };
  }

  readRefreshTokenFromCookie(cookieHeader?: string) {
    if (!cookieHeader) {
      return null;
    }

    for (const entry of cookieHeader.split(';')) {
      const [rawName, ...rawValueParts] = entry.trim().split('=');

      if (rawName !== this.getRefreshCookieName()) {
        continue;
      }

      const rawValue = rawValueParts.join('=').trim();

      if (!rawValue) {
        return null;
      }

      return decodeURIComponent(rawValue);
    }

    return null;
  }

  async register(body: AuthBody, guestSessionToken?: string) {
    await this.ensureSeedData();

    const email = body.email?.trim().toLowerCase();
    const password = body.password?.trim();
    const nickname = body.nickname?.trim();

    if (!email || !password || !nickname) {
      throw new BadRequestException(
        'email, password, and nickname are required',
      );
    }

    const existingAccount = await this.withMemberStoreFallback(
      () =>
        this.prisma.customerAccount.findUnique({
          where: { email },
        }),
      () => this.findInMemoryAccountByEmail(email),
    );

    if (existingAccount) {
      throw new ConflictException('account already exists');
    }

    const account = await this.withMemberStoreFallback(
      () =>
        this.prisma.customerAccount.create({
          data: {
            email,
            nickname,
            passwordHash: this.hashPassword(password),
          },
        }),
      () => this.createInMemoryAccount(email, password, nickname),
    );

    this.histories.set(account.id, {
      orders: [],
    });

    const claimedGuestSession = await this.claimGuestArtifacts(
      account.id,
      guestSessionToken,
    );

    return {
      customer: {
        id: account.id,
        email: account.email,
        nickname: account.nickname,
      },
      claimedGuestSession,
    };
  }

  async login(
    body: AuthBody,
    guestSessionToken?: string,
    context: AuthContext = {},
  ) {
    await this.ensureSeedData();

    const email = body.email?.trim().toLowerCase();
    const password = body.password?.trim();

    if (!email || !password) {
      throw new BadRequestException('email and password are required');
    }

    const account = await this.withMemberStoreFallback(
      () =>
        this.prisma.customerAccount.findUnique({
          where: { email },
        }),
      () => this.findInMemoryAccountByEmail(email),
    );

    if (!account || !this.verifyPassword(password, account.passwordHash)) {
      throw new UnauthorizedException('invalid credentials');
    }

    const claimedGuestSession = await this.claimGuestArtifacts(
      account.id,
      guestSessionToken,
    );
    const { accessToken, expiresAt } = this.issueAccessToken(account.id);
    const { refreshToken } = await this.issueRefreshSession(
      account.id,
      context,
    );

    return {
      accessToken,
      expiresAt: expiresAt.toISOString(),
      refreshToken,
      customer: {
        id: account.id,
        email: account.email,
        nickname: account.nickname,
      },
      claimedGuestSession,
    };
  }

  async refresh(cookieHeader?: string, context: AuthContext = {}) {
    await this.ensureSeedData();

    const refreshSession = await this.getRefreshSessionRecord(cookieHeader);

    if (!refreshSession) {
      throw new UnauthorizedException('refresh token required');
    }

    if (refreshSession.revokedAt || refreshSession.replacedById) {
      await this.revokeRefreshFamily(refreshSession.tokenFamily);
      throw new UnauthorizedException('refresh token required');
    }

    if (refreshSession.expiresAt.getTime() <= Date.now()) {
      await this.revokeRefreshFamily(refreshSession.tokenFamily);
      throw new UnauthorizedException('refresh token required');
    }

    const account = await this.getAccountById(refreshSession.customerId);
    const { refreshToken } = await this.rotateRefreshSession(
      refreshSession,
      context,
    );
    const { accessToken, expiresAt } = this.issueAccessToken(account.id);

    return {
      accessToken,
      expiresAt: expiresAt.toISOString(),
      refreshToken,
      customer: {
        id: account.id,
        email: account.email,
        nickname: account.nickname,
      },
    };
  }

  async logout(cookieHeader?: string) {
    const refreshToken = this.readRefreshTokenFromCookie(cookieHeader);

    if (!refreshToken) {
      return {
        ok: true,
      };
    }

    const refreshSession =
      await this.getRefreshSessionRecordByToken(refreshToken);

    if (refreshSession) {
      await this.revokeRefreshFamily(refreshSession.tokenFamily);
    }

    return {
      ok: true,
    };
  }

  async getSession(authorization?: string) {
    await this.ensureSeedData();

    const { account, expiresAt } = await this.requireAccount(authorization);

    return {
      authenticated: true,
      customer: {
        id: account.id,
        email: account.email,
        nickname: account.nickname,
      },
      expiresAt: expiresAt.toISOString(),
    };
  }

  async getOrders(authorization?: string) {
    const { account } = await this.requireAccount(authorization);
    const persistedOrders = await this.withMemberStoreFallback(
      () =>
        this.prisma.bookOrder.findMany({
          where: {
            customerId: account.id,
          },
          include: {
            draft: {
              select: {
                title: true,
              },
            },
          },
          orderBy: [{ placedAt: 'desc' }, { createdAt: 'desc' }],
        }),
      () => [] as PersistedBookOrderRecord[],
    );
    const projectedOrders =
      this.customerOrderProjectionService.listMemberOrders(account.id);
    const orderMap = new Map<string, CustomerOrderSummary>();

    for (const item of persistedOrders) {
      orderMap.set(item.orderNumber, this.serializePersistedOrder(item));
    }

    for (const item of this.getAccountHistory(account.id).orders) {
      orderMap.set(item.orderNumber, item);
    }

    for (const item of projectedOrders) {
      orderMap.set(item.orderNumber, item);
    }

    return {
      items: [...orderMap.values()].map(serializeCustomerOrderSummary),
    };
  }

  async requireMemberCustomerId(authorization?: string) {
    const { account } = await this.requireAccount(authorization);
    return account.id;
  }

  async lookupGuestOrder(body: LookupBody) {
    const orderUid = body.orderUid?.trim();
    const orderNumber = body.orderNumber?.trim();
    const lookupCode = body.lookupCode?.trim();

    if ((!orderUid && !orderNumber) || !lookupCode) {
      throw new BadRequestException(
        'orderUid or orderNumber, and lookupCode are required',
      );
    }

    const persistedOrder = await this.withMemberStoreFallback(
      () =>
        this.prisma.bookOrder.findFirst({
          where: {
            lookupCodeHash: this.hashSecret(lookupCode),
            OR: [
              ...(orderUid ? [{ orderUid }] : []),
              ...(orderNumber ? [{ orderNumber }] : []),
            ],
          },
          include: {
            draft: {
              select: {
                title: true,
              },
            },
          },
        }),
      () => null as PersistedBookOrderRecord | null,
    );
    const legacyOrder =
      (orderUid
        ? ([...this.guestOrders.values()].find(
            (item) => item.orderUid === orderUid,
          ) ?? null)
        : null) ??
      (orderNumber ? (this.guestOrders.get(orderNumber) ?? null) : null);
    const order =
      (persistedOrder ? this.serializePersistedOrder(persistedOrder) : null) ??
      (legacyOrder && legacyOrder.lookupCodeHash === this.hashSecret(lookupCode)
        ? serializeCustomerOrderSummary(legacyOrder)
        : null);

    if (!order) {
      throw new NotFoundException('order not found');
    }

    return {
      order: serializeCustomerOrderSummary(order),
      retrieval: {
        method: 'guest_lookup',
      },
    };
  }

  private async ensureSeedData() {
    if (!this.seedPromise) {
      this.seedPromise = this.withMemberStoreFallback(
        async () => {
          const existingDemoAccount =
            await this.prisma.customerAccount.findUnique({
              where: {
                email: 'member@example.com',
              },
            });
          if (!existingDemoAccount) {
            await this.prisma.customerAccount.create({
              data: {
                id: 'member-demo',
                email: 'member@example.com',
                nickname: '대화책 고객',
                passwordHash: this.hashPassword('pass1234'),
              },
            });
          }

          await this.seedDemoMemberOrders('member-demo');

          if (!this.shouldSeedDemoGuestSessions()) {
            return;
          }

          await this.prisma.guestSession.upsert({
            where: {
              browserKey: 'guest-session-demo',
            },
            update: {},
            create: {
              browserKey: 'guest-session-demo',
            },
          });

          await this.prisma.guestSession.upsert({
            where: {
              browserKey: 'guest-session-previous',
            },
            update: {},
            create: {
              browserKey: 'guest-session-previous',
            },
          });
        },
        () => {
          this.ensureInMemoryDemoAccount();
        },
      );
    }

    await this.seedPromise;
  }

  private shouldSeedDemoGuestSessions() {
    return process.env.NODE_ENV === 'test';
  }

  private shouldSeedDemoMemberOrders() {
    return process.env.NODE_ENV !== 'test';
  }

  private hashPassword(value: string) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(value, salt, 64).toString('hex');

    return `scrypt:${salt}:${derived}`;
  }

  private verifyPassword(value: string, storedHash: string) {
    const [algorithm, salt, expectedHash] = storedHash.split(':');

    if (algorithm !== 'scrypt' || !salt || !expectedHash) {
      return false;
    }

    const actualHash = crypto.scryptSync(value, salt, 64).toString('hex');
    const expectedBuffer = Buffer.from(expectedHash, 'hex');
    const actualBuffer = Buffer.from(actualHash, 'hex');

    if (expectedBuffer.length !== actualBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
  }

  private hashSecret(value: string) {
    return crypto.createHash('sha256').update(value).digest('hex');
  }

  private getAccessTokenLifetimeMs() {
    const value = Number(process.env.CUSTOMER_ACCESS_TOKEN_TTL_MS);
    return Number.isFinite(value) && value > 0 ? value : 1000 * 60 * 15;
  }

  private getRefreshTokenLifetimeMs() {
    const value = Number(process.env.CUSTOMER_REFRESH_TOKEN_TTL_MS);
    return Number.isFinite(value) && value > 0
      ? value
      : 1000 * 60 * 60 * 24 * 30;
  }

  private shouldUseSecureCookies() {
    const configured = process.env.CUSTOMER_REFRESH_COOKIE_SECURE?.trim();

    if (configured === 'true') {
      return true;
    }

    if (configured === 'false') {
      return false;
    }

    return process.env.NODE_ENV === 'production';
  }

  private getAccessTokenSecret() {
    const configured = process.env.CUSTOMER_JWT_SECRET?.trim();

    if (configured) {
      return configured;
    }

    if (process.env.NODE_ENV === 'production') {
      throw new Error('CUSTOMER_JWT_SECRET is required in production');
    }

    return 'dev-customer-jwt-secret';
  }

  private async seedDemoMemberOrders(customerId: string) {
    if (!this.shouldSeedDemoMemberOrders()) {
      return;
    }

    const demoOrders = [
      {
        orderNumber: 'or_5Mla76j2Zpzg',
        status: 'confirmed',
        rawStatusCode: 30,
        rawStatusDisplay: '제작확정',
        nextStep: '제작 파일 확인 후 인쇄가 시작됩니다.',
        placedAt: '2026-04-08T09:40:00.000Z',
        canCancel: true,
        canPatchShipping: true,
      },
      {
        orderNumber: 'or_8Lqs14nQxvKe',
        status: 'processing',
        rawStatusCode: 20,
        rawStatusDisplay: '결제완료',
        nextStep: '제작 접수가 완료되어 순차적으로 작업이 시작됩니다.',
        placedAt: '2026-04-08T08:15:00.000Z',
        canCancel: true,
        canPatchShipping: true,
      },
      {
        orderNumber: 'or_2Wfs90bHmRta',
        status: 'in_production',
        rawStatusCode: 40,
        rawStatusDisplay: '제작중',
        nextStep: '인쇄와 제본이 진행 중입니다.',
        placedAt: '2026-04-07T14:20:00.000Z',
        canCancel: false,
        canPatchShipping: false,
      },
      {
        orderNumber: 'or_7Knv55pLsQde',
        status: 'production_complete',
        rawStatusCode: 50,
        rawStatusDisplay: '제작완료',
        nextStep: '출고 준비가 진행 중입니다.',
        placedAt: '2026-04-07T10:05:00.000Z',
        canCancel: false,
        canPatchShipping: false,
      },
      {
        orderNumber: 'or_1Qhz83fRtLmw',
        status: 'shipped',
        rawStatusCode: 60,
        rawStatusDisplay: '배송중',
        nextStep: '택배 이동 중입니다. 수령 전까지 배송 상태를 확인해 주세요.',
        placedAt: '2026-04-06T16:30:00.000Z',
        canCancel: false,
        canPatchShipping: false,
      },
      {
        orderNumber: 'or_9Pcx42mVnSga',
        status: 'delivered',
        rawStatusCode: 70,
        rawStatusDisplay: '배송완료',
        nextStep: '전달이 완료되었습니다. 추억을 펼쳐보세요.',
        placedAt: '2026-04-06T09:10:00.000Z',
        canCancel: false,
        canPatchShipping: false,
      },
      {
        orderNumber: 'or_4Tmd68kYpVre',
        status: 'confirmed',
        rawStatusCode: 30,
        rawStatusDisplay: '제작확정',
        nextStep: '제작이 곧 시작됩니다.',
        placedAt: '2026-04-05T18:45:00.000Z',
        canCancel: true,
        canPatchShipping: true,
      },
      {
        orderNumber: 'or_3Gyb27uNqXph',
        status: 'processing',
        rawStatusCode: 20,
        rawStatusDisplay: '결제완료',
        nextStep: '제작 대기열에 등록되었습니다.',
        placedAt: '2026-04-05T11:00:00.000Z',
        canCancel: true,
        canPatchShipping: true,
      },
      {
        orderNumber: 'or_6Jpe31cKrWtn',
        status: 'cancelled',
        rawStatusCode: 90,
        rawStatusDisplay: '취소완료',
        nextStep: '주문이 취소되었습니다.',
        placedAt: '2026-04-04T17:05:00.000Z',
        canCancel: false,
        canPatchShipping: false,
      },
      {
        orderNumber: 'or_0Nzr74dFxQla',
        status: 'confirmed',
        rawStatusCode: 30,
        rawStatusDisplay: '제작확정',
        nextStep: '제작 파일 검수가 완료되었습니다.',
        placedAt: '2026-04-04T08:30:00.000Z',
        canCancel: true,
        canPatchShipping: true,
      },
      {
        orderNumber: 'or_5Bmv63tHpYsk',
        status: 'shipped',
        rawStatusCode: 60,
        rawStatusDisplay: '배송중',
        nextStep: '배송 기사님이 상품을 전달 중입니다.',
        placedAt: '2026-04-03T15:40:00.000Z',
        canCancel: false,
        canPatchShipping: false,
      },
      {
        orderNumber: 'or_8Dqa26wLmCjf',
        status: 'delivered',
        rawStatusCode: 70,
        rawStatusDisplay: '배송완료',
        nextStep: '수령이 완료되었습니다.',
        placedAt: '2026-04-03T09:25:00.000Z',
        canCancel: false,
        canPatchShipping: false,
      },
    ] as const;

    await Promise.all(
      demoOrders.map((order, index) =>
        this.prisma.bookOrder.upsert({
          where: {
            orderNumber: order.orderNumber,
          },
          update: {},
          create: {
            orderUid: order.orderNumber,
            orderNumber: order.orderNumber,
            status: order.status,
            rawStatusCode: order.rawStatusCode,
            rawStatusDisplay: order.rawStatusDisplay,
            placedAt: new Date(order.placedAt),
            nextStep: order.nextStep,
            customerId,
            canCancel: order.canCancel,
            canPatchShipping: order.canPatchShipping,
            recipientName: `데모 고객 ${index + 1}`,
            recipientPhone: '010-1234-5678',
            postalCode: '06101',
            address1: '서울시 성동구 성수이로 1',
            address2: `${index + 1}층`,
            shippingMemo: '데모 seed 주문',
            totalAmount: 32900 + index * 1200,
            createdAt: new Date(order.placedAt),
          },
        }),
      ),
    );
  }

  private issueAccessToken(customerId: string) {
    const issuedAtSeconds = Math.floor(Date.now() / 1000);
    const expiresAtSeconds =
      issuedAtSeconds + Math.floor(this.getAccessTokenLifetimeMs() / 1000);
    const claims: AccessTokenClaims = {
      sub: customerId,
      exp: expiresAtSeconds,
      iat: issuedAtSeconds,
      typ: 'access',
      ver: 1,
    };
    const header = this.toBase64Url(
      JSON.stringify({
        alg: 'HS256',
        typ: 'JWT',
      }),
    );
    const payload = this.toBase64Url(JSON.stringify(claims));
    const signature = this.signJwtValue(`${header}.${payload}`);

    return {
      accessToken: `${header}.${payload}.${signature}`,
      expiresAt: new Date(expiresAtSeconds * 1000),
    };
  }

  private resolveAccessTokenClaims(authorization?: string) {
    const token = this.extractBearerToken(authorization);

    if (!token) {
      return null;
    }

    const parts = token.split('.');

    if (parts.length !== 3) {
      return null;
    }

    const [header, payload, signature] = parts;
    const expectedSignature = this.signJwtValue(`${header}.${payload}`);
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
    const actualBuffer = Buffer.from(signature, 'utf8');

    if (expectedBuffer.length !== actualBuffer.length) {
      return null;
    }

    if (!crypto.timingSafeEqual(expectedBuffer, actualBuffer)) {
      return null;
    }

    try {
      const claims = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8'),
      ) as Partial<AccessTokenClaims>;

      if (
        claims.typ !== 'access' ||
        claims.ver !== 1 ||
        typeof claims.sub !== 'string' ||
        typeof claims.exp !== 'number'
      ) {
        return null;
      }

      if (claims.exp * 1000 <= Date.now()) {
        return null;
      }

      return claims as AccessTokenClaims;
    } catch {
      return null;
    }
  }

  private extractBearerToken(authorization?: string) {
    if (!authorization) {
      return null;
    }

    const [scheme, token] = authorization.trim().split(/\s+/, 2);

    if (!scheme || !token || scheme.toLowerCase() !== 'bearer') {
      return null;
    }

    return token;
  }

  private toBase64Url(value: string) {
    return Buffer.from(value, 'utf8').toString('base64url');
  }

  private signJwtValue(value: string) {
    return crypto
      .createHmac('sha256', this.getAccessTokenSecret())
      .update(value)
      .digest('base64url');
  }

  private async issueRefreshSession(
    customerId: string,
    context: AuthContext,
    tokenFamily?: string,
  ) {
    const refreshToken = this.generateRefreshToken();
    const refreshTokenHash = this.hashSecret(refreshToken);
    const now = new Date();
    const sessionData = {
      customerId,
      refreshTokenHash,
      tokenFamily: tokenFamily ?? `refresh-family-${crypto.randomUUID()}`,
      expiresAt: new Date(now.getTime() + this.getRefreshTokenLifetimeMs()),
      lastUsedAt: now,
      userAgent: context.userAgent ?? null,
      ip: context.ip ?? null,
    };
    const refreshSession = await this.withMemberStoreFallback(
      () =>
        this.prisma.refreshSession.create({
          data: sessionData,
        }),
      () => this.createInMemoryRefreshSession(sessionData),
    );

    return {
      refreshToken,
      refreshSession,
    };
  }

  private async rotateRefreshSession(
    refreshSession: RefreshSessionRecord,
    context: AuthContext,
  ) {
    const now = new Date();
    const next = await this.issueRefreshSession(
      refreshSession.customerId,
      context,
      refreshSession.tokenFamily,
    );

    await this.withMemberStoreFallback(
      () =>
        this.prisma.refreshSession.update({
          where: {
            id: refreshSession.id,
          },
          data: {
            revokedAt: now,
            replacedById: next.refreshSession.id,
            lastUsedAt: now,
            userAgent: context.userAgent ?? refreshSession.userAgent,
            ip: context.ip ?? refreshSession.ip,
          },
        }),
      () =>
        this.updateInMemoryRefreshSession(refreshSession.id, {
          revokedAt: now,
          replacedById: next.refreshSession.id,
          lastUsedAt: now,
          userAgent: context.userAgent ?? refreshSession.userAgent,
          ip: context.ip ?? refreshSession.ip,
        }),
    );

    return next;
  }

  private async revokeRefreshFamily(tokenFamily: string) {
    const now = new Date();

    await this.withMemberStoreFallback(
      () =>
        this.prisma.refreshSession.updateMany({
          where: {
            tokenFamily,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
            lastUsedAt: now,
          },
        }),
      () => {
        let count = 0;

        for (const session of this.refreshSessionsById.values()) {
          if (session.tokenFamily !== tokenFamily || session.revokedAt) {
            continue;
          }

          count += 1;
          this.updateInMemoryRefreshSession(session.id, {
            revokedAt: now,
            lastUsedAt: now,
          });
        }

        return { count };
      },
    );
  }

  private generateRefreshToken() {
    return `refresh_${crypto.randomUUID()}_${crypto.randomBytes(32).toString('hex')}`;
  }

  private async getRefreshSessionRecord(cookieHeader?: string) {
    const refreshToken = this.readRefreshTokenFromCookie(cookieHeader);

    if (!refreshToken) {
      return null;
    }

    return this.getRefreshSessionRecordByToken(refreshToken);
  }

  private async getRefreshSessionRecordByToken(refreshToken: string) {
    const refreshSession = await this.withMemberStoreFallback(
      () =>
        this.prisma.refreshSession.findUnique({
          where: {
            refreshTokenHash: this.hashSecret(refreshToken),
          },
        }),
      () => this.getInMemoryRefreshSessionByHash(this.hashSecret(refreshToken)),
    );

    if (!refreshSession) {
      return null;
    }

    return refreshSession;
  }

  private async requireAccount(authorization?: string) {
    const claims = this.resolveAccessTokenClaims(authorization);

    if (!claims) {
      throw new UnauthorizedException('member access token required');
    }

    return {
      account: await this.getAccountById(claims.sub),
      expiresAt: new Date(claims.exp * 1000),
    };
  }

  private async getAccountById(id: string) {
    const account = await this.withMemberStoreFallback(
      () =>
        this.prisma.customerAccount.findUnique({
          where: { id },
        }),
      () => this.accounts.get(id) ?? null,
    );

    if (!account) {
      throw new UnauthorizedException('account not found');
    }

    return account;
  }

  private getAccountHistory(customerId: string) {
    const history = this.histories.get(customerId);

    if (history) {
      return history;
    }

    const nextHistory = {
      orders: [] as CustomerOrderSummary[],
    };

    this.histories.set(customerId, nextHistory);

    return nextHistory;
  }

  private async claimGuestArtifacts(
    customerId: string,
    guestSessionToken?: string,
  ) {
    if (!guestSessionToken) {
      return false;
    }

    const guestSession = this.useInMemoryMemberStore
      ? null
      : await this.withMemberStoreFallback(
          () =>
            this.prisma.guestSession.findUnique({
              where: {
                browserKey: guestSessionToken,
              },
            }),
          () => null,
        );

    const guestSessionArtifacts =
      guestSession ?? this.guestSessions.get(guestSessionToken);

    if (!guestSessionArtifacts) {
      return false;
    }

    const guestArtifacts = this.guestSessions.get(guestSessionToken);
    let claimedPersistedArtifacts = false;

    if (guestArtifacts) {
      const history = this.getAccountHistory(customerId);
      history.orders.push(...guestArtifacts.orders);
      this.guestSessions.delete(guestSessionToken);
    }

    if (!this.useInMemoryMemberStore && guestSession) {
      const [draftUpdate, orderUpdate] = await Promise.all([
        this.withMemberStoreFallback(
          () =>
            this.prisma.draft.updateMany({
              where: {
                guestSessionId: guestSession.id,
              },
              data: {
                customerId,
                guestSessionId: null,
              },
            }),
          () => ({ count: 0 }),
        ),
        this.withMemberStoreFallback(
          () =>
            this.prisma.bookOrder.updateMany({
              where: {
                guestSessionId: guestSession.id,
              },
              data: {
                customerId,
                guestSessionId: null,
              },
            }),
          () => ({ count: 0 }),
        ),
      ]);

      claimedPersistedArtifacts =
        draftUpdate.count > 0 || orderUpdate.count > 0;
      await this.withMemberStoreFallback(
        () =>
          this.prisma.guestSession.deleteMany({
            where: {
              browserKey: guestSessionToken,
            },
          }),
        () => ({ count: 0 }),
      );
    }

    return claimedPersistedArtifacts || Boolean(guestArtifacts);
  }

  private ensureInMemoryDemoAccount() {
    const existing = this.findInMemoryAccountByEmail('member@example.com');

    if (existing) {
      return existing;
    }

    const account = this.storeInMemoryAccount({
      id: 'member-demo',
      email: 'member@example.com',
      nickname: '대화책 고객',
      passwordHash: this.hashPassword('pass1234'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return account;
  }

  private findInMemoryAccountByEmail(email: string) {
    const accountId = this.accountsByEmail.get(email);

    if (!accountId) {
      return null;
    }

    return this.accounts.get(accountId) ?? null;
  }

  private createInMemoryAccount(
    email: string,
    password: string,
    nickname: string,
  ) {
    const account = this.storeInMemoryAccount({
      id: `member-${crypto.randomUUID()}`,
      email,
      nickname,
      passwordHash: this.hashPassword(password),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    this.histories.set(account.id, {
      orders: [],
    });

    return account;
  }

  private storeInMemoryAccount(account: AccountRecord) {
    this.accounts.set(account.id, account);
    this.accountsByEmail.set(account.email, account.id);
    return account;
  }

  private createInMemoryRefreshSession(
    input: Pick<
      RefreshSessionRecord,
      | 'customerId'
      | 'refreshTokenHash'
      | 'tokenFamily'
      | 'expiresAt'
      | 'lastUsedAt'
      | 'userAgent'
      | 'ip'
    >,
  ) {
    const refreshSession: RefreshSessionRecord = {
      id: `refresh-${crypto.randomUUID()}`,
      refreshTokenHash: input.refreshTokenHash,
      tokenFamily: input.tokenFamily,
      customerId: input.customerId,
      expiresAt: input.expiresAt,
      revokedAt: null,
      replacedById: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastUsedAt: input.lastUsedAt,
      userAgent: input.userAgent,
      ip: input.ip,
    };

    this.refreshSessionsById.set(refreshSession.id, refreshSession);
    this.refreshSessionIdsByHash.set(
      refreshSession.refreshTokenHash,
      refreshSession.id,
    );

    return refreshSession;
  }

  private updateInMemoryRefreshSession(
    refreshSessionId: string,
    patch: Partial<RefreshSessionRecord>,
  ) {
    const current = this.refreshSessionsById.get(refreshSessionId);

    if (!current) {
      return null;
    }

    const next = {
      ...current,
      ...patch,
      updatedAt: new Date(),
    };

    this.refreshSessionsById.set(refreshSessionId, next);

    if (
      patch.refreshTokenHash &&
      patch.refreshTokenHash !== current.refreshTokenHash
    ) {
      this.refreshSessionIdsByHash.delete(current.refreshTokenHash);
      this.refreshSessionIdsByHash.set(
        patch.refreshTokenHash,
        refreshSessionId,
      );
    }

    return next;
  }

  private getInMemoryRefreshSessionByHash(refreshTokenHash: string) {
    const refreshSessionId = this.refreshSessionIdsByHash.get(refreshTokenHash);

    if (!refreshSessionId) {
      return null;
    }

    return this.refreshSessionsById.get(refreshSessionId) ?? null;
  }

  private shouldUseInMemoryFallback(error: unknown) {
    return (
      error instanceof Error &&
      /can't reach database server|P1001|ECONNREFUSED|Connection refused/i.test(
        error.message,
      )
    );
  }

  private async withMemberStoreFallback<T>(
    operation: () => Promise<T>,
    fallback: () => Promise<T> | T,
  ) {
    if (this.useInMemoryMemberStore) {
      return await fallback();
    }

    try {
      return await operation();
    } catch (error) {
      if (!this.shouldUseInMemoryFallback(error)) {
        throw error;
      }

      this.useInMemoryMemberStore = true;
      return await fallback();
    }
  }

  private serializePersistedOrder(
    order: PersistedBookOrderRecord,
  ): CustomerOrderSummary {
    return {
      orderUid: order.orderUid ?? order.orderNumber,
      orderNumber: order.orderNumber,
      title: order.draft?.title ?? order.orderNumber,
      status: this.normalizeOrderStatus(order.status),
      createdAt: order.createdAt.toISOString(),
      placedAt: (order.placedAt ?? order.createdAt).toISOString(),
      nextStep:
        order.nextStep ??
        this.defaultNextStep(this.normalizeOrderStatus(order.status)),
      rawOrderStatusCode: order.rawStatusCode,
      rawOrderStatusKey: order.rawStatusKey,
      rawOrderStatusDisplay: order.rawStatusDisplay,
      canCancel: order.canCancel ?? false,
      canPatchShipping: order.canPatchShipping ?? false,
      recipientName: order.recipientName,
      recipientPhone: order.recipientPhone,
      postalCode: order.postalCode,
      address1: order.address1,
      address2: order.address2,
      shippingMemo: order.shippingMemo,
      trackingNumber: order.trackingNumber,
      trackingCarrier: order.trackingCarrier,
      updatedAt: order.updatedAt.toISOString(),
    };
  }

  private normalizeOrderStatus(status: string): CustomerOrderSummary['status'] {
    if (status === 'confirmed' || status === 'shipped') {
      return status;
    }

    return 'processing';
  }

  private defaultNextStep(status: CustomerOrderSummary['status']) {
    if (status === 'confirmed') {
      return '주문 제작 상태를 내 주문에서 계속 확인하세요.';
    }

    if (status === 'shipped') {
      return '배송이 시작되었습니다. 수령 전까지 상태를 다시 확인할 수 있습니다.';
    }

    return '주문 요청이 접수되었고 제작 준비가 시작됩니다.';
  }
}
