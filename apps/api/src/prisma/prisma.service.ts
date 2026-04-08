import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleDestroy, OnModuleInit
{
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      await this.ensureCustomerOwnershipConstraints();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'unknown prisma bootstrap error';

      this.logger.warn(`Skipping ownership constraint bootstrap: ${message}`);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async ensureCustomerOwnershipConstraints() {
    await this.$executeRawUnsafe(`
      ALTER TABLE "Draft"
      DROP CONSTRAINT IF EXISTS "draft_customer_or_guest_owner";
    `);
    await this.$executeRawUnsafe(`
      ALTER TABLE "Draft"
      ADD CONSTRAINT "draft_customer_or_guest_owner"
      CHECK (num_nonnulls("customerId", "guestSessionId") = 1) NOT VALID;
    `);
    await this.$executeRawUnsafe(`
      ALTER TABLE "BookOrder"
      DROP CONSTRAINT IF EXISTS "book_order_customer_or_guest_owner";
    `);
    await this.$executeRawUnsafe(`
      ALTER TABLE "BookOrder"
      ADD CONSTRAINT "book_order_customer_or_guest_owner"
      CHECK (num_nonnulls("customerId", "guestSessionId") = 1) NOT VALID;
    `);
  }
}
