import { BookprintWebhookService } from './bookprint-webhook.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BookprintWebhookService', () => {
  it('updates an existing order and stores webhook history', async () => {
    type BookOrderUpsertArgs = {
      where: { orderNumber: string };
      create: Record<string, unknown>;
      update: Record<string, unknown>;
    };
    type WebhookCreateArgs = {
      data: Record<string, unknown>;
    };
    const upsertMock = jest
      .fn<Promise<void>, [BookOrderUpsertArgs]>()
      .mockResolvedValue(undefined);
    const webhookCreateMock = jest
      .fn<Promise<void>, [WebhookCreateArgs]>()
      .mockResolvedValue(undefined);
    const bookOrder = {
      findFirst: jest
        .fn()
        .mockResolvedValueOnce({
          orderUid: 'or_live_001',
          orderNumber: 'or_live_001',
          customerId: null,
          guestSessionId: 'guest-session-row-1',
          draftId: 'job_001',
        })
        .mockResolvedValue(null),
      upsert: upsertMock,
    };
    const draft = {
      findFirst: jest.fn().mockResolvedValue({
        id: 'job_001',
        bookUid: 'bk_live_001',
      }),
      update: jest.fn().mockResolvedValue(undefined),
    };
    const bookOrderWebhookEvent = {
      create: webhookCreateMock,
    };
    const prisma = {
      bookOrder,
      draft,
      bookOrderWebhookEvent,
    } as unknown as PrismaService;
    const service = new BookprintWebhookService(prisma);

    await expect(
      service.handleWebhook({
        event_uid: 'evt_g7h8i9j0',
        event_type: 'shipping.departed',
        created_at: '2026-04-08T03:00:00.000Z',
        data: {
          order_uid: 'or_live_001',
          item_uid: 'oi_live_001',
          tracking_number: '1234567890',
          tracking_carrier: 'CJ',
          shipped_at: '2026-04-08T03:00:00.000Z',
        },
      }),
    ).resolves.toEqual({ ok: true });

    const upsertCall = upsertMock.mock.calls[0]?.[0];
    const webhookCall = webhookCreateMock.mock.calls[0]?.[0];

    expect(upsertCall?.where).toEqual({
      orderNumber: 'or_live_001',
    });
    expect(upsertCall?.create).toMatchObject({
      status: 'shipped',
      rawStatusCode: 60,
      rawStatusKey: 'SHIPPED',
      canCancel: false,
      canPatchShipping: false,
      trackingNumber: '1234567890',
      trackingCarrier: 'CJ',
      lastWebhookEvent: 'shipping.departed',
    });
    expect(upsertCall?.update).toMatchObject({
      status: 'shipped',
      rawStatusCode: 60,
      rawStatusKey: 'SHIPPED',
      trackingNumber: '1234567890',
    });
    expect(webhookCall?.data).toMatchObject({
      orderUid: 'or_live_001',
      eventType: 'shipping.departed',
      statusKey: 'SHIPPED',
    });
  });
});
