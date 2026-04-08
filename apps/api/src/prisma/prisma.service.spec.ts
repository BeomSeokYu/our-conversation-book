import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  it('applies xor ownership constraints to draft and book order tables', async () => {
    const executeRawUnsafe = jest.fn().mockResolvedValue(undefined);

    await PrismaService.prototype.ensureCustomerOwnershipConstraints.call({
      $executeRawUnsafe: executeRawUnsafe,
    } as unknown as PrismaService);

    expect(executeRawUnsafe).toHaveBeenCalledTimes(4);

    const statements = executeRawUnsafe.mock.calls.map(([sql]) => String(sql));

    expect(statements[0]).toContain('ALTER TABLE "Draft"');
    expect(statements[0]).toContain(
      'DROP CONSTRAINT IF EXISTS "draft_customer_or_guest_owner"',
    );
    expect(statements[1]).toContain('ALTER TABLE "Draft"');
    expect(statements[1]).toContain(
      'CHECK (num_nonnulls("customerId", "guestSessionId") = 1) NOT VALID',
    );
    expect(statements[2]).toContain('ALTER TABLE "BookOrder"');
    expect(statements[2]).toContain(
      'DROP CONSTRAINT IF EXISTS "book_order_customer_or_guest_owner"',
    );
    expect(statements[3]).toContain('ALTER TABLE "BookOrder"');
    expect(statements[3]).toContain(
      'CHECK (num_nonnulls("customerId", "guestSessionId") = 1) NOT VALID',
    );
  });

  it('connects and bootstraps ownership constraints during module init', async () => {
    const connect = jest.fn().mockResolvedValue(undefined);
    const ensureCustomerOwnershipConstraints = jest
      .fn()
      .mockResolvedValue(undefined);
    const warn = jest.fn();

    await PrismaService.prototype.onModuleInit.call({
      $connect: connect,
      ensureCustomerOwnershipConstraints,
      logger: {
        warn,
      },
    } as unknown as PrismaService);

    expect(connect).toHaveBeenCalledTimes(1);
    expect(ensureCustomerOwnershipConstraints).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it('logs a warning instead of throwing when ownership bootstrap fails', async () => {
    const connect = jest.fn().mockResolvedValue(undefined);
    const ensureCustomerOwnershipConstraints = jest
      .fn()
      .mockRejectedValue(new Error('bootstrap failed'));
    const warn = jest.fn();

    await expect(
      PrismaService.prototype.onModuleInit.call({
        $connect: connect,
        ensureCustomerOwnershipConstraints,
        logger: {
          warn,
        },
      } as unknown as PrismaService),
    ).resolves.toBeUndefined();

    expect(connect).toHaveBeenCalledTimes(1);
    expect(ensureCustomerOwnershipConstraints).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      'Skipping ownership constraint bootstrap: bootstrap failed',
    );
  });
});
