import { Injectable } from '@nestjs/common';
import { DemoBookPrintClient } from './demo-bookprint.client';
import { LiveBookPrintClient } from './live-bookprint.client';
import type { BookPrintClient, BookPrintMode } from './bookprint.types';

@Injectable()
export class BookPrintRuntimeService {
  constructor(
    private readonly demoBookPrintClient: DemoBookPrintClient,
    private readonly liveBookPrintClient: LiveBookPrintClient,
  ) {}

  resolveMode(): BookPrintMode {
    const configured = (process.env.BOOKPRINT_MODE ??
      'auto') as BookPrintMode['configured'];

    if (configured === 'demo') {
      return { configured, effective: 'demo' };
    }

    if (configured === 'live') {
      return {
        configured,
        effective: process.env.BOOKPRINT_API_KEY ? 'live' : 'demo',
      };
    }

    return {
      configured: 'auto',
      effective: process.env.BOOKPRINT_API_KEY ? 'live' : 'demo',
    };
  }

  getClient(
    effective: BookPrintMode['effective'] = this.resolveMode().effective,
  ): BookPrintClient {
    return effective === 'live'
      ? this.liveBookPrintClient
      : this.demoBookPrintClient;
  }
}
