import { SweetBookSupportClient } from './sweetbook-support.client';

describe('SweetBookSupportClient', () => {
  const originalFetch = global.fetch;
  const originalBookPrintApiKey = process.env.BOOKPRINT_API_KEY;
  const originalBookPrintApiBaseUrl = process.env.BOOKPRINT_API_BASE_URL;

  beforeEach(() => {
    process.env.BOOKPRINT_API_KEY = 'support-key';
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

  function mockFetchOnce(data: unknown) {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({
        success: true,
        message: 'Success',
        data,
      }),
    } as never);
  }

  it('loads the credits balance from the configured SweetBook base URL', async () => {
    mockFetchOnce({
      accountUid: 'acc_001',
      balance: 100000,
      currency: 'KRW',
      env: 'test',
      createdAt: '2026-04-07T00:00:00.000Z',
      updatedAt: '2026-04-07T00:00:00.000Z',
    });
    const client = new SweetBookSupportClient();
    const creditsBalancePromise = client.getCreditsBalance();

    await expect(creditsBalancePromise).resolves.toEqual({
      accountUid: 'acc_001',
      balance: 100000,
      currency: 'KRW',
      env: 'test',
      createdAt: '2026-04-07T00:00:00.000Z',
      updatedAt: '2026-04-07T00:00:00.000Z',
    });

    const [url, init] = (global.fetch as jest.Mock).mock.calls[0] as [
      string,
      RequestInit,
    ];

    expect(url).toBe('https://api-sandbox.sweetbook.com/v1/credits');
    expect(init.method).toBe('GET');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer support-key',
    });
  });

  it('sends sandbox credit mutations with idempotency headers', async () => {
    mockFetchOnce({
      transactionUid: 'tx_001',
      amount: 100000,
      balanceAfter: 200000,
      currency: 'KRW',
    });
    const client = new SweetBookSupportClient();
    const chargePromise = client.chargeSandboxCredits(
      {
        amount: 100000,
        memo: '테스트 충전',
      },
      'charge-key-001',
    );

    await expect(chargePromise).resolves.toEqual({
      transactionUid: 'tx_001',
      amount: 100000,
      balanceAfter: 200000,
      currency: 'KRW',
    });

    const [url, init] = (global.fetch as jest.Mock).mock.calls[0] as [
      string,
      RequestInit,
    ];

    expect(url).toBe(
      'https://api-sandbox.sweetbook.com/v1/credits/sandbox/charge',
    );
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer support-key',
      'Content-Type': 'application/json',
      'Idempotency-Key': 'charge-key-001',
    });
    expect(init.body).toBe(
      JSON.stringify({
        amount: 100000,
        memo: '테스트 충전',
      }),
    );
  });

  it('updates webhook config and lists deliveries with query filters', async () => {
    mockFetchOnce({
      webhookUrl: 'https://example.com/webhooks/sweetbook',
      events: ['order.created', 'shipping.departed'],
      description: '주문 알림 수신',
      secretKey: 'whsk_12345678',
    });
    const client = new SweetBookSupportClient();
    const configPromise = client.upsertWebhookConfig({
      webhookUrl: 'https://example.com/webhooks/sweetbook',
      events: ['order.created', 'shipping.departed'],
      description: '주문 알림 수신',
    });

    await expect(configPromise).resolves.toEqual({
      webhookUrl: 'https://example.com/webhooks/sweetbook',
      events: ['order.created', 'shipping.departed'],
      description: '주문 알림 수신',
      secretKey: 'whsk_12345678',
    });

    const [configUrl, configInit] = (global.fetch as jest.Mock).mock
      .calls[0] as [string, RequestInit];

    expect(configUrl).toBe(
      'https://api-sandbox.sweetbook.com/v1/webhooks/config',
    );
    expect(configInit.method).toBe('PUT');
    expect(configInit.headers).toMatchObject({
      Authorization: 'Bearer support-key',
      'Content-Type': 'application/json',
    });

    mockFetchOnce({
      deliveries: [
        {
          deliveryUid: 'wh_001',
          eventType: 'order.created',
          status: 'FAILED',
          responseStatus: 500,
          responseBody: 'server error',
          createdAt: '2026-04-07T00:00:00.000Z',
        },
      ],
      total: 1,
      limit: 10,
      offset: 0,
    });
    const deliveriesPromise = client.listWebhookDeliveries({
      eventType: 'order.created',
      status: 'FAILED',
      limit: 10,
    });

    await expect(deliveriesPromise).resolves.toEqual([
      {
        deliveryUid: 'wh_001',
        eventType: 'order.created',
        status: 'FAILED',
        responseStatus: 500,
        responseBody: 'server error',
        createdAt: '2026-04-07T00:00:00.000Z',
      },
    ]);

    const [deliveriesUrl, deliveriesInit] = (global.fetch as jest.Mock).mock
      .calls[0] as [string, RequestInit];

    expect(deliveriesUrl).toBe(
      'https://api-sandbox.sweetbook.com/v1/webhooks/deliveries?eventType=order.created&status=FAILED&limit=10',
    );
    expect(deliveriesInit.method).toBe('GET');
    expect(deliveriesInit.headers).toMatchObject({
      Authorization: 'Bearer support-key',
    });
  });
});
