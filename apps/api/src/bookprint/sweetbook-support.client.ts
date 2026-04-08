import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  SweetBookCreditsBalance,
  SweetBookCreditTransaction,
  SweetBookSandboxCreditMutationRequest,
  SweetBookSandboxCreditMutationResponse,
  SweetBookSuccessEnvelope,
  SweetBookWebhookConfig,
  SweetBookWebhookConfigRequest,
  SweetBookWebhookDeleteResponse,
  SweetBookWebhookDeliveriesResponse,
  SweetBookWebhookDeliveryListItem,
  SweetBookWebhookDeliveryStatus,
  SweetBookWebhookEventType,
  SweetBookWebhookTestRequest,
  SweetBookWebhookTestResponse,
} from './sweetbook-api-reference.types';

const SWEETBOOK_LIVE_BASE_URL = 'https://api.sweetbook.com/v1';
const SWEETBOOK_SANDBOX_BASE_URL = 'https://api-sandbox.sweetbook.com/v1';

@Injectable()
export class SweetBookSupportClient {
  async getCreditsBalance(): Promise<SweetBookCreditsBalance> {
    const envelope = await this.request<SweetBookCreditsBalance>('/credits', {
      method: 'GET',
    });

    return envelope.data;
  }

  async listCreditTransactions(
    query: {
      limit?: number;
      offset?: number;
      createdFrom?: string;
      createdTo?: string;
    } = {},
  ): Promise<SweetBookCreditTransaction[]> {
    const envelope = await this.request<{
      transactions: SweetBookCreditTransaction[];
    }>(
      `/credits/transactions${this.buildQueryString({
        limit: query.limit,
        offset: query.offset,
        createdFrom: query.createdFrom,
        createdTo: query.createdTo,
      })}`,
      {
        method: 'GET',
      },
    );

    return envelope.data.transactions;
  }

  async chargeSandboxCredits(
    input: SweetBookSandboxCreditMutationRequest,
    idempotencyKey = `sandbox-charge-${randomUUID()}`,
  ): Promise<SweetBookSandboxCreditMutationResponse['data']> {
    const envelope = await this.request<
      SweetBookSandboxCreditMutationResponse['data']
    >('/credits/sandbox/charge', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(input),
    });

    return envelope.data;
  }

  async deductSandboxCredits(
    input: SweetBookSandboxCreditMutationRequest,
    idempotencyKey = `sandbox-deduct-${randomUUID()}`,
  ): Promise<SweetBookSandboxCreditMutationResponse['data']> {
    const envelope = await this.request<
      SweetBookSandboxCreditMutationResponse['data']
    >('/credits/sandbox/deduct', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(input),
    });

    return envelope.data;
  }

  async getWebhookConfig(): Promise<SweetBookWebhookConfig> {
    const envelope = await this.request<SweetBookWebhookConfig>(
      '/webhooks/config',
      {
        method: 'GET',
      },
    );

    return envelope.data;
  }

  async upsertWebhookConfig(
    input: SweetBookWebhookConfigRequest,
  ): Promise<SweetBookWebhookConfig> {
    const envelope = await this.request<SweetBookWebhookConfig>(
      '/webhooks/config',
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      },
    );

    return envelope.data;
  }

  async deleteWebhookConfig(): Promise<SweetBookWebhookDeleteResponse['data']> {
    const envelope = await this.request<SweetBookWebhookDeleteResponse['data']>(
      '/webhooks/config',
      {
        method: 'DELETE',
      },
    );

    return envelope.data;
  }

  async sendWebhookTest(
    input: SweetBookWebhookTestRequest = {},
  ): Promise<SweetBookWebhookTestResponse['data']> {
    const envelope = await this.request<SweetBookWebhookTestResponse['data']>(
      '/webhooks/test',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      },
    );

    return envelope.data;
  }

  async listWebhookDeliveries(
    query: {
      eventType?: SweetBookWebhookEventType;
      status?: SweetBookWebhookDeliveryStatus;
      limit?: number;
      offset?: number;
    } = {},
  ): Promise<SweetBookWebhookDeliveryListItem[]> {
    const envelope = await this.request<
      SweetBookWebhookDeliveriesResponse['data']
    >(
      `/webhooks/deliveries${this.buildQueryString({
        eventType: query.eventType,
        status: query.status,
        limit: query.limit,
        offset: query.offset,
      })}`,
      {
        method: 'GET',
      },
    );

    return envelope.data.deliveries;
  }

  private async request<T>(
    path: string,
    init: RequestInit,
  ): Promise<SweetBookSuccessEnvelope<T>> {
    const response = await fetch(`${this.getBaseUrl()}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.getApiKey()}`,
        ...(init.headers ?? {}),
      },
    });
    const payload = (await response.json()) as
      | SweetBookSuccessEnvelope<T>
      | {
          success: false;
          message: string;
          data: null;
          errors?: string[];
        };

    if (!response.ok || !payload.success) {
      const details =
        !payload.success && payload.errors?.length
          ? `: ${payload.errors.join(', ')}`
          : '';

      throw new Error(
        `SweetBook support request failed (${response.status}) ${payload.message}${details}`,
      );
    }

    return payload;
  }

  private buildQueryString(
    query: Record<string, string | number | undefined | null>,
  ) {
    const searchParams = new URLSearchParams();

    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') {
        continue;
      }

      searchParams.set(key, String(value));
    }

    const serialized = searchParams.toString();

    return serialized ? `?${serialized}` : '';
  }

  private getApiKey() {
    const apiKey = process.env.BOOKPRINT_API_KEY;

    if (!apiKey) {
      throw new Error(
        'BOOKPRINT_API_KEY is required for SweetBook support requests',
      );
    }

    return apiKey;
  }

  private getBaseUrl() {
    if (process.env.BOOKPRINT_API_BASE_URL) {
      return process.env.BOOKPRINT_API_BASE_URL;
    }

    return process.env.BOOKPRINT_API_ENV === 'live'
      ? SWEETBOOK_LIVE_BASE_URL
      : SWEETBOOK_SANDBOX_BASE_URL;
  }
}
