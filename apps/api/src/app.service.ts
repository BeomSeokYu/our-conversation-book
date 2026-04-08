import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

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

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  async getHealth(): Promise<HealthResponse> {
    const base = {
      service: 'our-conversation-book-api',
      modes: {
        ai: process.env.AI_MODE ?? 'auto',
        bookprint: process.env.BOOKPRINT_MODE ?? 'auto',
      },
      time: new Date().toISOString(),
    };

    try {
      await this.prisma.$queryRaw`SELECT 1`;

      return {
        ...base,
        status: 'ok',
        database: 'connected',
      };
    } catch {
      return {
        ...base,
        status: 'degraded',
        database: 'unreachable',
      };
    }
  }
}
