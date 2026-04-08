import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

jest.setTimeout(45000);

type HealthResponse = {
  service: string;
  status: 'ok' | 'degraded';
  database: 'connected' | 'unreachable';
  modes: {
    ai: string;
    bookprint: string;
  };
  time: string;
};

type KakaoUploadPreviewResponse = {
  parsed: {
    format: 'txt' | 'csv';
    metadata: {
      conversationTitle: string | null;
      exportedAt: string | null;
    };
    messageCount: number;
    episodes: unknown[];
  };
  assemblyDraft: {
    suggestedCoverTitle: string;
    suggestedDateRange: string | null;
    suggestedContentTemplate:
      | 'diary-cover-photo'
      | 'diary-gallery'
      | 'diary-long-text';
  };
};

function projectRoot() {
  return path.resolve(__dirname, '..', '..', '..');
}

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  const modes =
    typeof candidate.modes === 'object' && candidate.modes !== null
      ? (candidate.modes as Record<string, unknown>)
      : null;

  return (
    candidate.service === 'our-conversation-book-api' &&
    (candidate.status === 'ok' || candidate.status === 'degraded') &&
    (candidate.database === 'connected' ||
      candidate.database === 'unreachable') &&
    typeof candidate.time === 'string' &&
    modes?.ai === (process.env.AI_MODE ?? 'auto') &&
    modes.bookprint === (process.env.BOOKPRINT_MODE ?? 'auto')
  );
}

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  it('/api (GET)', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect({
        service: 'our-conversation-book-api',
        status: 'ready',
        health: '/api/health',
        customerAccess: {
          memberRegister: '/api/auth/register',
          memberLogin: '/api/auth/login',
          memberRefresh: '/api/auth/refresh',
          memberLogout: '/api/auth/logout',
          guestOrderLookup: '/api/orders/lookup',
          memberSession: '/api/auth/me',
          memberOrders: '/api/account/orders',
        },
      });
  });

  it('/api/health (GET)', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);
    const body: unknown = response.body;

    expect(isHealthResponse(body)).toBe(true);

    if (!isHealthResponse(body)) {
      throw new Error('Unexpected health response shape');
    }

    expect(body.time).toEqual(expect.any(String));
  });

  it('/api/uploads/kakao/preview (POST) parses both sample formats into assembly hints', async () => {
    const csvContent = fs.readFileSync(
      path.join(
        projectRoot(),
        'fixtures',
        'kakao',
        'format-samples',
        'macos-export.csv',
      ),
      'utf8',
    );
    const txtContent = fs.readFileSync(
      path.join(
        projectRoot(),
        'fixtures',
        'kakao',
        'format-samples',
        'windows-export.txt',
      ),
      'utf8',
    );

    await request(app.getHttpServer())
      .post('/api/uploads/kakao/preview')
      .send({
        fileName: 'macos-export.csv',
        content: csvContent,
      })
      .expect(201)
      .expect((response) => {
        const body = response.body as KakaoUploadPreviewResponse;

        expect(body.parsed.format).toBe('csv');
        expect(body.parsed.messageCount).toBeGreaterThan(0);
        expect(body.assemblyDraft.suggestedCoverTitle.length).toBeGreaterThan(
          0,
        );
        expect(body.assemblyDraft.suggestedDateRange).toContain('2025.03.14');
      });

    await request(app.getHttpServer())
      .post('/api/uploads/kakao/preview')
      .send({
        fileName: 'windows-export.txt',
        content: txtContent,
      })
      .expect(201)
      .expect((response) => {
        const body = response.body as KakaoUploadPreviewResponse;

        expect(body.parsed.format).toBe('txt');
        expect(body.parsed.metadata.conversationTitle).toContain('민아');
        expect(body.parsed.episodes.length).toBeGreaterThan(0);
        expect([
          'diary-cover-photo',
          'diary-gallery',
          'diary-long-text',
        ]).toContain(body.assemblyDraft.suggestedContentTemplate);
      });
  }, 15000);

  afterEach(async () => {
    await app.close();
  });
});
