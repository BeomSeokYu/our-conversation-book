import crypto from 'node:crypto';
import { Test } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { createCustomerPrismaStub } from '../../test/support/customer-prisma.stub';
import { CustomerAccessService } from './customer-access.service';
import { CustomerOrderProjectionService } from './customer-order-projection.service';
import { serializeCustomerOrderSummary } from './customer-order-summary';

function hashPasswordForTest(value: string) {
  const salt = 'review-fix-salt';
  const derived = crypto.scryptSync(value, salt, 64).toString('hex');

  return `scrypt:${salt}:${derived}`;
}

function toAuthorization(accessToken: string) {
  return `Bearer ${accessToken}`;
}

function toRefreshCookie(refreshToken: string) {
  return `customer_refresh_token=${encodeURIComponent(refreshToken)}`;
}

describe('CustomerAccessService', () => {
  let service: CustomerAccessService;
  let prisma: ReturnType<typeof createCustomerPrismaStub>;

  beforeEach(async () => {
    prisma = createCustomerPrismaStub();

    const moduleRef = await Test.createTestingModule({
      providers: [
        CustomerAccessService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
        CustomerOrderProjectionService,
      ],
    }).compile();

    service = moduleRef.get(CustomerAccessService);
  });

  it('stores a password hash instead of plain text on register', async () => {
    const register = await service.register({
      email: 'fresh@example.com',
      nickname: '새 고객',
      password: 'welcome123',
    });

    const storedAccount = await prisma.customerAccount.findUnique({
      where: { email: 'fresh@example.com' },
    });

    expect(register.customer.email).toBe('fresh@example.com');
    expect(register.customer.nickname).toBe('새 고객');
    expect(storedAccount?.passwordHash).toContain('scrypt:');
    expect(storedAccount?.nickname).toBe('새 고객');
    expect(storedAccount?.passwordHash).not.toBe('welcome123');
  });

  it('returns authenticated session data after login', async () => {
    const login = await service.login({
      email: 'member@example.com',
      password: 'pass1234',
    });

    expect(login.customer.email).toBe('member@example.com');
    expect(login.customer.nickname).toBe('대화책 고객');
    await expect(
      service.getSession(toAuthorization(login.accessToken)),
    ).resolves.toMatchObject({
      authenticated: true,
      customer: {
        email: 'member@example.com',
        nickname: '대화책 고객',
      },
    });
  });

  it('does not overwrite an existing member password during demo seed setup', async () => {
    await prisma.customerAccount.create({
      data: {
        id: 'real-member',
        email: 'member@example.com',
        passwordHash: hashPasswordForTest('real-pass-1234'),
      },
    });

    const login = await service.login({
      email: 'member@example.com',
      password: 'real-pass-1234',
    });

    expect(login.customer.email).toBe('member@example.com');
    await expect(
      service.login({
        email: 'member@example.com',
        password: 'pass1234',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('revokes the refresh session on logout', async () => {
    const login = await service.login({
      email: 'member@example.com',
      password: 'pass1234',
    });

    await expect(
      service.logout(toRefreshCookie(login.refreshToken)),
    ).resolves.toEqual({
      ok: true,
    });
    await expect(
      service.refresh(toRefreshCookie(login.refreshToken)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns member orders for a valid session', async () => {
    const login = await service.login({
      email: 'member@example.com',
      password: 'pass1234',
    });

    const orders = await service.getOrders(toAuthorization(login.accessToken));

    expect(Array.isArray(orders.items)).toBe(true);
  });

  it('claims the current guest session artifacts on login', async () => {
    const login = await service.login(
      {
        email: 'member@example.com',
        password: 'pass1234',
      },
      'guest-session-demo',
    );

    expect(login.claimedGuestSession).toBe(true);
    const orders = await service.getOrders(toAuthorization(login.accessToken));

    expect(
      orders.items.some((item) => item.orderNumber === 'GUEST-CURRENT-001'),
    ).toBe(true);
    expect(
      orders.items.some((item) => item.orderNumber === 'GUEST-PREVIOUS-001'),
    ).toBe(false);
  });

  it('claims only the current guest session artifacts on register', async () => {
    const register = await service.register(
      {
        email: 'guest-claim@example.com',
        nickname: '게스트 고객',
        password: 'welcome123',
      },
      'guest-session-demo',
    );

    const login = await service.login({
      email: 'guest-claim@example.com',
      password: 'welcome123',
    });
    const orders = await service.getOrders(toAuthorization(login.accessToken));

    expect(register.claimedGuestSession).toBe(true);
    expect(
      orders.items.some((item) => item.orderNumber === 'GUEST-CURRENT-001'),
    ).toBe(true);
    expect(
      orders.items.some((item) => item.orderNumber === 'GUEST-PREVIOUS-001'),
    ).toBe(false);
  });

  it('looks up guest orders with order number and lookup code', async () => {
    await expect(
      service.lookupGuestOrder({
        orderNumber: 'GUEST-LEGACY-001',
        lookupCode: 'LOOKUP-123456',
      }),
    ).resolves.toMatchObject({
      order: {
        orderUid: 'or_guest_legacy_001',
        orderNumber: 'GUEST-LEGACY-001',
      },
      retrieval: {
        method: 'guest_lookup',
      },
    });
  });

  it('looks up guest orders with order uid and lookup code', async () => {
    await expect(
      service.lookupGuestOrder({
        orderUid: 'or_guest_legacy_001',
        lookupCode: 'LOOKUP-123456',
      }),
    ).resolves.toMatchObject({
      order: {
        orderUid: 'or_guest_legacy_001',
        orderNumber: 'GUEST-LEGACY-001',
      },
      retrieval: {
        method: 'guest_lookup',
      },
    });
  });

  it('keeps member history and guest lookup on the same order summary fields', async () => {
    const login = await service.login(
      {
        email: 'member@example.com',
        password: 'pass1234',
      },
      'guest-session-demo',
    );
    const orders = await service.getOrders(toAuthorization(login.accessToken));
    const guestLookup = await service.lookupGuestOrder({
      orderNumber: 'GUEST-LEGACY-001',
      lookupCode: 'LOOKUP-123456',
    });

    expect(Object.keys(orders.items[0] ?? {}).sort()).toEqual([
      'address1',
      'address2',
      'canCancel',
      'canPatchShipping',
      'createdAt',
      'nextStep',
      'orderNumber',
      'orderUid',
      'placedAt',
      'postalCode',
      'rawOrderStatusCode',
      'rawOrderStatusDisplay',
      'rawOrderStatusKey',
      'recipientName',
      'recipientPhone',
      'shippingMemo',
      'status',
      'title',
      'trackingCarrier',
      'trackingNumber',
      'updatedAt',
    ]);
    expect(Object.keys(guestLookup.order).sort()).toEqual(
      Object.keys(serializeCustomerOrderSummary(guestLookup.order)).sort(),
    );
    expect('lookupCodeHash' in guestLookup.order).toBe(false);
  });

  it('blocks member-only history without a session token', async () => {
    await expect(service.logout(undefined)).resolves.toEqual({ ok: true });
    await expect(service.getSession(undefined)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.getOrders(undefined)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('blocks account session lookup without a session token', async () => {
    await expect(service.getSession(undefined)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects duplicate member registration', async () => {
    await expect(
      service.register({
        email: 'member@example.com',
        nickname: '중복 고객',
        password: 'pass1234',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects invalid credentials', async () => {
    await expect(
      service.login({
        email: 'member@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('falls back to an in-memory demo member store when the database is unavailable', async () => {
    const databaseDownError = new Error(
      "Can't reach database server at `localhost:5432`.",
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        CustomerAccessService,
        {
          provide: PrismaService,
          useValue: {
            customerAccount: {
              findUnique: jest.fn().mockRejectedValue(databaseDownError),
              create: jest.fn().mockRejectedValue(databaseDownError),
            },
            refreshSession: {
              create: jest.fn().mockRejectedValue(databaseDownError),
              findUnique: jest.fn().mockRejectedValue(databaseDownError),
              update: jest.fn().mockRejectedValue(databaseDownError),
              updateMany: jest.fn().mockRejectedValue(databaseDownError),
            },
            guestSession: {
              findUnique: jest.fn().mockRejectedValue(databaseDownError),
              upsert: jest.fn().mockRejectedValue(databaseDownError),
              deleteMany: jest.fn().mockRejectedValue(databaseDownError),
            },
          },
        },
        CustomerOrderProjectionService,
      ],
    }).compile();

    const fallbackService = moduleRef.get(CustomerAccessService);
    const login = await fallbackService.login({
      email: 'member@example.com',
      password: 'pass1234',
    });
    const orders = await fallbackService.getOrders(
      toAuthorization(login.accessToken),
    );

    await expect(
      fallbackService.getSession(toAuthorization(login.accessToken)),
    ).resolves.toMatchObject({
      authenticated: true,
      customer: {
        email: 'member@example.com',
        nickname: '대화책 고객',
      },
    });
    expect(orders.items).toEqual([]);
  });
});
