import { DemoFixturesService } from '../demo-fixtures/demo-fixtures.service';
import { DemoBookPrintClient } from './demo-bookprint.client';
import { LiveBookPrintClient } from './live-bookprint.client';
import { BookPrintRuntimeService } from './bookprint-runtime.service';

describe('BookPrintRuntimeService', () => {
  const originalBookPrintMode = process.env.BOOKPRINT_MODE;
  const originalBookPrintApiKey = process.env.BOOKPRINT_API_KEY;

  afterEach(() => {
    if (originalBookPrintMode === undefined) {
      delete process.env.BOOKPRINT_MODE;
    } else {
      process.env.BOOKPRINT_MODE = originalBookPrintMode;
    }

    if (originalBookPrintApiKey === undefined) {
      delete process.env.BOOKPRINT_API_KEY;
    } else {
      process.env.BOOKPRINT_API_KEY = originalBookPrintApiKey;
    }
  });

  function createRuntime() {
    const demoBookPrintClient = new DemoBookPrintClient();
    const liveBookPrintClient = new LiveBookPrintClient();
    const runtime = new BookPrintRuntimeService(
      demoBookPrintClient,
      liveBookPrintClient,
    );

    return {
      demoBookPrintClient,
      liveBookPrintClient,
      runtime,
    };
  }

  it('keeps demo and live clients on the same seven-method contract', () => {
    const { demoBookPrintClient, liveBookPrintClient } = createRuntime();

    for (const client of [demoBookPrintClient, liveBookPrintClient]) {
      expect(typeof client.createBook).toBe('function');
      expect(typeof client.upsertCover).toBe('function');
      expect(typeof client.uploadPhoto).toBe('function');
      expect(typeof client.appendContent).toBe('function');
      expect(typeof client.finalizeBook).toBe('function');
      expect(typeof client.createEstimate).toBe('function');
      expect(typeof client.createOrder).toBe('function');
    }
  });

  it('selects the live adapter when BOOKPRINT_MODE=live and a key exists', () => {
    process.env.BOOKPRINT_MODE = 'live';
    process.env.BOOKPRINT_API_KEY = 'live-key';

    const { runtime, liveBookPrintClient } = createRuntime();

    expect(runtime.resolveMode()).toEqual({
      configured: 'live',
      effective: 'live',
    });
    expect(runtime.getClient()).toBe(liveBookPrintClient);
  });

  it('falls back to the demo adapter when BOOKPRINT_MODE=live without a key', () => {
    process.env.BOOKPRINT_MODE = 'live';
    delete process.env.BOOKPRINT_API_KEY;

    const { runtime, demoBookPrintClient } = createRuntime();

    expect(runtime.resolveMode()).toEqual({
      configured: 'live',
      effective: 'demo',
    });
    expect(runtime.getClient()).toBe(demoBookPrintClient);
  });

  it('selects the demo adapter when BOOKPRINT_MODE=demo', () => {
    process.env.BOOKPRINT_MODE = 'demo';
    delete process.env.BOOKPRINT_API_KEY;

    const { runtime, demoBookPrintClient } = createRuntime();

    expect(runtime.resolveMode()).toEqual({
      configured: 'demo',
      effective: 'demo',
    });
    expect(runtime.getClient()).toBe(demoBookPrintClient);
  });

  it('selects the live adapter in auto mode when a key exists', () => {
    process.env.BOOKPRINT_MODE = 'auto';
    process.env.BOOKPRINT_API_KEY = 'live-key';

    const { runtime, liveBookPrintClient } = createRuntime();

    expect(runtime.resolveMode()).toEqual({
      configured: 'auto',
      effective: 'live',
    });
    expect(runtime.getClient()).toBe(liveBookPrintClient);
  });

  it('falls back to the demo adapter in auto mode without a key', () => {
    process.env.BOOKPRINT_MODE = 'auto';
    delete process.env.BOOKPRINT_API_KEY;

    const { runtime, demoBookPrintClient } = createRuntime();

    expect(runtime.resolveMode()).toEqual({
      configured: 'auto',
      effective: 'demo',
    });
    expect(runtime.getClient()).toBe(demoBookPrintClient);
  });

  it('supports a deterministic demo SweetBook assembly path', async () => {
    const { demoBookPrintClient } = createRuntime();
    const created = await demoBookPrintClient.createBook({
      draftId: 'guest-draft-001',
      title: '우리의 대화책 초안',
      bookSpecUid: 'PHOTOBOOK_A4_SC',
    });
    const cover = await demoBookPrintClient.upsertCover({
      bookUid: created.bookUid,
      bookSpecUid: created.bookSpecUid,
      theme: '일기장B',
      templateUid: '4QNiQs0CmBNZ',
      parameters: {
        spineTitle: '우리의 대화책',
        dateRange: '2026.04.01 -\n2026.04.07',
      },
    });
    const photo = await demoBookPrintClient.uploadPhoto({
      bookUid: created.bookUid,
      originalName: 'cover.png',
      mimeType: 'image/png',
      bytesBase64: Buffer.from('demo-photo').toString('base64'),
    });
    const content = await demoBookPrintClient.appendContent({
      bookUid: created.bookUid,
      bookSpecUid: created.bookSpecUid,
      theme: '일기장B',
      templateUid: '58edh76I0rYa',
      templateKind: 'content',
      breakBefore: 'page',
      parameters: {
        photo1: photo.fileName,
        date: '4.07',
        title: 'Alignment probe',
        diaryText: 'SweetBook 조립형 flow를 점검하는 데모 페이지입니다.',
      },
    });
    const finalized = await demoBookPrintClient.finalizeBook({
      bookUid: created.bookUid,
    });
    const estimate = await demoBookPrintClient.createEstimate({
      items: [{ bookUid: created.bookUid, quantity: 1 }],
      shipping: {
        recipientName: '홍길동',
        recipientPhone: '010-1234-5678',
        postalCode: '06101',
        address1: '서울시 성동구 성수이로 1',
      },
    });
    const order = await demoBookPrintClient.createOrder({
      items: [{ bookUid: created.bookUid, quantity: 1 }],
      shipping: {
        recipientName: '홍길동',
        recipientPhone: '010-1234-5678',
        postalCode: '06101',
        address1: '서울시 성동구 성수이로 1',
      },
      externalRef: 'demo-order-flow',
    });

    expect(created.implementation).toBe('demo');
    expect(cover.result).toBe('inserted');
    expect(photo.fileName).toContain('demo-photo-');
    expect(content.pageCount).toBeGreaterThan(0);
    expect(finalized.pageCount).toBe(24);
    expect(estimate.items[0]?.bookUid).toBe(created.bookUid);
    expect(order.orderUid).toContain('or_demo_');
    expect(order.orderNumber).toBe(order.orderUid);
    expect(order.status).toBe('processing');
  });

  it('uses the shared runtime resolver for fixture bookprint mode', () => {
    process.env.BOOKPRINT_MODE = 'live';
    delete process.env.BOOKPRINT_API_KEY;

    const { runtime } = createRuntime();
    const demoFixturesService = new DemoFixturesService(runtime);

    expect(
      demoFixturesService.getFixtureById('txt-only').modes.bookprint,
    ).toEqual(runtime.resolveMode());
  });
});
