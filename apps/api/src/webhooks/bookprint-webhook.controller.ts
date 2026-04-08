import { Body, Controller, Headers, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { BookprintWebhookService } from './bookprint-webhook.service';

@Controller('webhooks/bookprint')
export class BookprintWebhookController {
  constructor(
    private readonly bookprintWebhookService: BookprintWebhookService,
  ) {}

  @Post()
  async receiveWebhook(
    @Req() request: Request & { rawBody?: Buffer },
    @Body() body: Record<string, unknown>,
    @Headers('x-webhook-signature') signature?: string,
    @Headers('x-webhook-timestamp') timestamp?: string,
  ) {
    this.bookprintWebhookService.verifySignature({
      rawBody: request.rawBody,
      signature,
      timestamp,
    });

    return this.bookprintWebhookService.handleWebhook(
      body as Parameters<BookprintWebhookService['handleWebhook']>[0],
    );
  }
}
