import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { createCustomerPrismaStub } from './support/customer-prisma.stub';

type LoginResponse = {
  accessToken: string;
  customer: {
    email: string;
  };
  claimedGuestSession: boolean;
};

type SessionResponse = {
  authenticated: boolean;
  customer?: {
    email: string;
  };
};

type CollectionResponse = {
  items: Array<{
    id?: string;
    orderUid?: string;
    orderNumber?: string;
    title?: string;
    status?: string;
    createdAt?: string;
    placedAt?: string;
    nextStep?: string;
  }>;
};

type RegisterResponse = {
  customer: {
    email: string;
  };
  claimedGuestSession: boolean;
};

type GuestLookupResponse = {
  order: {
    orderUid: string;
    orderNumber: string;
    title: string;
    status: string;
    createdAt: string;
    placedAt: string;
    nextStep: string;
  };
  retrieval: {
    method: string;
  };
};

function toAuthorization(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
  };
}

function readRefreshCookie(response: request.Response) {
  return response.headers['set-cookie']?.[0];
}

describe('CustomerAccess (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(createCustomerPrismaStub())
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  it('supports member login/session/orders and claims the current guest session', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('x-guest-session-token', 'guest-session-demo')
      .send({
        email: 'member@example.com',
        password: 'pass1234',
      })
      .expect(201);

    const loginBody = loginResponse.body as LoginResponse;

    expect(loginBody.accessToken.split('.')).toHaveLength(3);
    expect(loginBody.claimedGuestSession).toBe(true);
    expect(readRefreshCookie(loginResponse)).toContain(
      'customer_refresh_token=',
    );

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set(toAuthorization(loginBody.accessToken))
      .expect(200)
      .expect((response) => {
        const body = response.body as SessionResponse;

        expect(body.authenticated).toBe(true);
        expect(body.customer?.email).toBe('member@example.com');
      });

    await request(app.getHttpServer())
      .get('/api/account/orders')
      .set(toAuthorization(loginBody.accessToken))
      .expect(200)
      .expect((response) => {
        const body = response.body as CollectionResponse;
        const firstOrder = body.items[0];

        expect(body.items).toHaveLength(1);
        expect(Object.keys(firstOrder ?? {}).sort()).toEqual(
          expect.arrayContaining([
            'createdAt',
            'nextStep',
            'orderNumber',
            'orderUid',
            'placedAt',
            'status',
            'title',
          ]),
        );
        expect(
          body.items.some((item) => item.orderNumber === 'GUEST-CURRENT-001'),
        ).toBe(true);
        expect(
          body.items.some((item) => item.orderNumber === 'GUEST-PREVIOUS-001'),
        ).toBe(false);
      });
  });

  it('rotates the refresh cookie and returns a new access token', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'member@example.com',
        password: 'pass1234',
      })
      .expect(201);

    const originalRefreshCookie = readRefreshCookie(loginResponse);

    expect(originalRefreshCookie).toBeTruthy();

    const refreshResponse = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', originalRefreshCookie ?? '')
      .expect(200);

    expect(
      (refreshResponse.body as LoginResponse).accessToken.split('.'),
    ).toHaveLength(3);
    expect(readRefreshCookie(refreshResponse)).toContain(
      'customer_refresh_token=',
    );
    expect(readRefreshCookie(refreshResponse)).not.toEqual(
      originalRefreshCookie,
    );
  });

  it('claims only the current guest session on register', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/api/auth/register')
      .set('x-guest-session-token', 'guest-session-demo')
      .send({
        email: 'claim-register@example.com',
        password: 'welcome123',
        nickname: '등록 고객',
      })
      .expect(201);

    const registerBody = registerResponse.body as RegisterResponse;

    expect(registerBody.claimedGuestSession).toBe(true);

    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'claim-register@example.com',
        password: 'welcome123',
      })
      .expect(201);

    const { accessToken } = loginResponse.body as LoginResponse;

    await request(app.getHttpServer())
      .get('/api/account/orders')
      .set(toAuthorization(accessToken))
      .expect(200)
      .expect((response) => {
        const body = response.body as CollectionResponse;

        expect(
          body.items.some((item) => item.orderNumber === 'GUEST-CURRENT-001'),
        ).toBe(true);
        expect(
          body.items.some((item) => item.orderNumber === 'GUEST-PREVIOUS-001'),
        ).toBe(false);
      });
  });

  it('supports self-service member registration without exposing passwordHash', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'fresh@example.com',
        password: 'welcome123',
        nickname: '새 고객',
      })
      .expect(201)
      .expect((response) => {
        const body = response.body as RegisterResponse &
          Record<string, unknown>;

        expect(body.customer.email).toBe('fresh@example.com');
        expect('passwordHash' in body).toBe(false);
      });
  });

  it('revokes the current refresh session on logout', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'member@example.com',
        password: 'pass1234',
      })
      .expect(201);

    const refreshCookie = readRefreshCookie(loginResponse);

    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Cookie', refreshCookie ?? '')
      .expect(200)
      .expect({ ok: true });

    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', refreshCookie ?? '')
      .expect(401);
  });

  it('returns 401 for member-only endpoints without an access token', async () => {
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    await request(app.getHttpServer()).get('/api/account/orders').expect(401);
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .expect(200)
      .expect({ ok: true });
  });

  it('supports guest order lookup with order number and lookup code', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/lookup')
      .send({
        orderNumber: 'GUEST-LEGACY-001',
        lookupCode: 'LOOKUP-123456',
      })
      .expect(201)
      .expect((response) => {
        const body = response.body as GuestLookupResponse;

        expect(body.order).toEqual(
          expect.objectContaining({
            orderUid: 'or_guest_legacy_001',
            orderNumber: 'GUEST-LEGACY-001',
            status: 'processing',
            title: '비회원 주문 샘플',
            createdAt: '2026-04-06T00:00:00.000Z',
            placedAt: '2026-04-06T00:00:00.000Z',
            nextStep: '주문번호와 조회코드로 주문 상태를 다시 확인하세요.',
          }),
        );
        expect(body.retrieval.method).toBe('guest_lookup');
        expect('lookupCodeHash' in body).toBe(false);
        expect('lookupCodeHash' in body.order).toBe(false);
      });
  });

  it('supports guest order lookup with order uid and lookup code', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/lookup')
      .send({
        orderUid: 'or_guest_legacy_001',
        lookupCode: 'LOOKUP-123456',
      })
      .expect(201)
      .expect((response) => {
        const body = response.body as GuestLookupResponse;

        expect(body.order).toEqual(
          expect.objectContaining({
            orderUid: 'or_guest_legacy_001',
            orderNumber: 'GUEST-LEGACY-001',
            status: 'processing',
            title: '비회원 주문 샘플',
            createdAt: '2026-04-06T00:00:00.000Z',
            placedAt: '2026-04-06T00:00:00.000Z',
            nextStep: '주문번호와 조회코드로 주문 상태를 다시 확인하세요.',
          }),
        );
      });
  });

  it('rejects guest lookup with a wrong lookup code', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/lookup')
      .send({
        orderNumber: 'GUEST-LEGACY-001',
        lookupCode: 'WRONG-CODE',
      })
      .expect(404)
      .expect((response) => {
        expect(response.body).toEqual({
          statusCode: 404,
          message: 'order not found',
          error: 'Not Found',
        });
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
