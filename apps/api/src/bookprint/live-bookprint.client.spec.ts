import { LiveBookPrintClient } from './live-bookprint.client';

describe('LiveBookPrintClient', () => {
  const originalFetch = global.fetch;
  const originalBookPrintApiKey = process.env.BOOKPRINT_API_KEY;
  const originalBookPrintApiBaseUrl = process.env.BOOKPRINT_API_BASE_URL;

  beforeEach(() => {
    process.env.BOOKPRINT_API_KEY = 'live-key';
    process.env.BOOKPRINT_API_BASE_URL = 'https://api-sandbox.sweetbook.com/v1';
  });

  afterEach(() => {
    global.fetch = originalFetch;

    if (originalBookPrintApiKey === undefined) {
      delete process.env.BOOKPRINT_API_KEY;
    } else {
      process.env.BOOKPRINT_API_KEY = originalBookPrintApiKey;
    }

    if (originalBookPrintApiBaseUrl === undefined) {
      delete process.env.BOOKPRINT_API_BASE_URL;
    } else {
      process.env.BOOKPRINT_API_BASE_URL = originalBookPrintApiBaseUrl;
    }
  });

  it('patches shipping with the flat SweetBook request shape', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({
        success: true,
        message: 'Success',
        data: {
          updatedAt: '2026-04-08T12:00:00.000Z',
        },
      }),
    } as never);

    const client = new LiveBookPrintClient();

    await expect(
      client.updateOrderShipping({
        orderUid: 'or_live_001',
        shipping: {
          recipientName: '홍길동',
          recipientPhone: '010-1234-5678',
          postalCode: '06101',
          address1: '서울시 성동구 성수이로 1',
          address2: '7층',
          memo: '문 앞에 놓아 주세요.',
        },
      }),
    ).resolves.toEqual({
      implementation: 'live',
      orderUid: 'or_live_001',
      updatedAt: '2026-04-08T12:00:00.000Z',
    });

    const [url, init] = (global.fetch as jest.Mock).mock.calls[0] as [
      string,
      RequestInit,
    ];

    expect(url).toBe(
      'https://api-sandbox.sweetbook.com/v1/orders/or_live_001/shipping',
    );
    expect(init.method).toBe('PATCH');
    expect(init.body).toBe(
      JSON.stringify({
        recipientName: '홍길동',
        recipientPhone: '010-1234-5678',
        postalCode: '06101',
        address1: '서울시 성동구 성수이로 1',
        address2: '7층',
        shippingMemo: '문 앞에 놓아 주세요.',
      }),
    );
  });
});
