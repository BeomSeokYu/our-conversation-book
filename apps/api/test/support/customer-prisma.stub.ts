type CustomerAccountRecord = {
  id: string;
  email: string;
  nickname: string | null;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
};

type RefreshSessionRecord = {
  id: string;
  refreshTokenHash: string;
  tokenFamily: string;
  customerId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastUsedAt: Date | null;
  userAgent: string | null;
  ip: string | null;
};

type GuestSessionRecord = {
  id: string;
  browserKey: string;
  createdAt: Date;
  updatedAt: Date;
};

type DraftRecord = {
  id: string;
  title: string;
  summary: string | null;
  sourceType: string;
  sourceFileName: string | null;
  format: string | null;
  rawSourceId: string | null;
  status: string;
  bookUid: string | null;
  pageCount: number | null;
  minimumPageCount: number | null;
  canOrder: boolean | null;
  errorMessage: string | null;
  previewPayload: unknown;
  coverImage: string | null;
  customerId: string | null;
  guestSessionId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type BookOrderRecord = {
  id: string;
  orderUid: string | null;
  orderNumber: string;
  lookupCodeHash: string | null;
  status: string;
  placedAt: Date | null;
  nextStep: string | null;
  createdAt: Date;
  updatedAt: Date;
  draftId: string | null;
  customerId: string | null;
  guestSessionId: string | null;
};

export function createCustomerPrismaStub() {
  const accountsById = new Map<string, CustomerAccountRecord>();
  const accountsByEmail = new Map<string, CustomerAccountRecord>();
  const refreshSessionsById = new Map<string, RefreshSessionRecord>();
  const refreshSessionIdsByHash = new Map<string, string>();
  const guestSessionsByBrowserKey = new Map<string, GuestSessionRecord>();
  const draftsById = new Map<string, DraftRecord>();
  const draftsByBookUid = new Map<string, DraftRecord>();
  const ordersByNumber = new Map<string, BookOrderRecord>();

  function storeAccount(account: CustomerAccountRecord) {
    accountsById.set(account.id, account);
    accountsByEmail.set(account.email, account);
    return account;
  }

  function createAccount(data: {
    id?: string;
    email: string;
    nickname?: string | null;
    passwordHash: string;
  }) {
    const account: CustomerAccountRecord = {
      id: data.id ?? `member-${accountsById.size + 1}`,
      email: data.email,
      nickname: data.nickname ?? null,
      passwordHash: data.passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return storeAccount(account);
  }

  function storeDraft(draft: DraftRecord) {
    draftsById.set(draft.id, draft);

    if (draft.bookUid) {
      draftsByBookUid.set(draft.bookUid, draft);
    }

    return draft;
  }

  function storeOrder(order: BookOrderRecord) {
    ordersByNumber.set(order.orderNumber, order);
    return order;
  }

  function storeRefreshSession(session: RefreshSessionRecord) {
    refreshSessionsById.set(session.id, session);
    refreshSessionIdsByHash.set(session.refreshTokenHash, session.id);
    return session;
  }

  return {
    customerAccount: {
      findUnique({ where }: { where: { id?: string; email?: string } }) {
        if (where.id) {
          return Promise.resolve(accountsById.get(where.id) ?? null);
        }

        if (where.email) {
          return Promise.resolve(accountsByEmail.get(where.email) ?? null);
        }

        return Promise.resolve(null);
      },
      create({
        data,
      }: {
        data: {
          id?: string;
          email: string;
          nickname?: string | null;
          passwordHash: string;
        };
      }) {
        return Promise.resolve(createAccount(data));
      },
      upsert({
        where,
        create,
        update,
      }: {
        where: { email: string };
        create: {
          id?: string;
          email: string;
          nickname?: string | null;
          passwordHash: string;
        };
        update: { passwordHash?: string; nickname?: string | null };
      }) {
        const existing = accountsByEmail.get(where.email);

        if (existing) {
          const next: CustomerAccountRecord = {
            ...existing,
            nickname: update.nickname ?? existing.nickname,
            passwordHash: update.passwordHash ?? existing.passwordHash,
            updatedAt: new Date(),
          };

          return Promise.resolve(storeAccount(next));
        }

        return Promise.resolve(createAccount(create));
      },
    },
    refreshSession: {
      create({
        data,
      }: {
        data: {
          refreshTokenHash: string;
          tokenFamily: string;
          customerId: string;
          expiresAt: Date;
          lastUsedAt?: Date | null;
          userAgent?: string | null;
          ip?: string | null;
        };
      }) {
        const session: RefreshSessionRecord = {
          id: `refresh-session-row-${refreshSessionsById.size + 1}`,
          refreshTokenHash: data.refreshTokenHash,
          tokenFamily: data.tokenFamily,
          customerId: data.customerId,
          expiresAt: data.expiresAt,
          revokedAt: null,
          replacedById: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastUsedAt: data.lastUsedAt ?? null,
          userAgent: data.userAgent ?? null,
          ip: data.ip ?? null,
        };

        return Promise.resolve(storeRefreshSession(session));
      },
      findUnique({ where }: { where: { refreshTokenHash: string } }) {
        const sessionId = refreshSessionIdsByHash.get(where.refreshTokenHash);

        return Promise.resolve(
          sessionId ? (refreshSessionsById.get(sessionId) ?? null) : null,
        );
      },
      update({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<RefreshSessionRecord>;
      }) {
        const current = refreshSessionsById.get(where.id);

        if (!current) {
          throw new Error(`refresh session not found: ${where.id}`);
        }

        return Promise.resolve(
          storeRefreshSession({
            ...current,
            ...data,
            updatedAt: new Date(),
          }),
        );
      },
      updateMany({
        where,
        data,
      }: {
        where: { tokenFamily?: string; revokedAt?: Date | null };
        data: Partial<RefreshSessionRecord>;
      }) {
        let count = 0;

        for (const session of refreshSessionsById.values()) {
          const matchesTokenFamily = where.tokenFamily
            ? session.tokenFamily === where.tokenFamily
            : true;
          const matchesRevokedAt =
            where.revokedAt === undefined
              ? true
              : session.revokedAt?.getTime() === where.revokedAt?.getTime();

          if (!matchesTokenFamily || !matchesRevokedAt) {
            continue;
          }

          count += 1;
          storeRefreshSession({
            ...session,
            ...data,
            updatedAt: new Date(),
          });
        }

        return Promise.resolve({
          count,
        });
      },
    },
    guestSession: {
      findUnique({ where }: { where: { browserKey: string } }) {
        return Promise.resolve(
          guestSessionsByBrowserKey.get(where.browserKey) ?? null,
        );
      },
      upsert({
        where,
        create,
      }: {
        where: { browserKey: string };
        update: Record<string, never>;
        create: { browserKey: string };
      }) {
        const existing = guestSessionsByBrowserKey.get(where.browserKey);

        if (existing) {
          return Promise.resolve(existing);
        }

        const guestSession: GuestSessionRecord = {
          id: `guest-session-row-${guestSessionsByBrowserKey.size + 1}`,
          browserKey: create.browserKey,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        guestSessionsByBrowserKey.set(guestSession.browserKey, guestSession);

        return Promise.resolve(guestSession);
      },
      deleteMany({ where }: { where: { browserKey: string } }) {
        const deleted = guestSessionsByBrowserKey.delete(where.browserKey);

        return Promise.resolve({
          count: deleted ? 1 : 0,
        });
      },
    },
    draft: {
      upsert({
        where,
        create,
        update,
      }: {
        where: { id: string };
        create: Omit<DraftRecord, 'createdAt' | 'updatedAt'> & {
          createdAt?: Date;
          updatedAt?: Date;
        };
        update: Partial<DraftRecord>;
      }) {
        const existing = draftsById.get(where.id);

        if (existing) {
          return Promise.resolve(
            storeDraft({
              ...existing,
              ...update,
              updatedAt: new Date(),
            }),
          );
        }

        return Promise.resolve(
          storeDraft({
            ...create,
            createdAt: create.createdAt ?? new Date(),
            updatedAt: create.updatedAt ?? new Date(),
          }),
        );
      },
      update({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<DraftRecord>;
      }) {
        const existing = draftsById.get(where.id);

        if (!existing) {
          throw new Error(`draft not found: ${where.id}`);
        }

        return Promise.resolve(
          storeDraft({
            ...existing,
            ...data,
            updatedAt: new Date(),
          }),
        );
      },
      updateMany({
        where,
        data,
      }: {
        where: { id?: string; guestSessionId?: string; customerId?: string };
        data: Partial<DraftRecord>;
      }) {
        let count = 0;

        for (const draft of draftsById.values()) {
          const matches =
            (where.id ? draft.id === where.id : true) &&
            (where.guestSessionId
              ? draft.guestSessionId === where.guestSessionId
              : true) &&
            (where.customerId ? draft.customerId === where.customerId : true);

          if (!matches) {
            continue;
          }

          count += 1;
          storeDraft({
            ...draft,
            ...data,
            updatedAt: new Date(),
          });
        }

        return Promise.resolve({ count });
      },
      findMany({
        where,
      }: {
        where?: { customerId?: string | null };
        orderBy?: unknown;
      }) {
        const items = [...draftsById.values()].filter((draft) =>
          where?.customerId ? draft.customerId === where.customerId : true,
        );

        return Promise.resolve(items);
      },
      findFirst({ where }: { where?: { bookUid?: string | null } }) {
        if (!where?.bookUid) {
          return Promise.resolve(null);
        }

        return Promise.resolve(draftsByBookUid.get(where.bookUid) ?? null);
      },
    },
    bookOrder: {
      upsert({
        where,
        create,
        update,
      }: {
        where: { orderNumber: string };
        create: Omit<BookOrderRecord, 'id' | 'createdAt' | 'updatedAt'> & {
          id?: string;
          createdAt?: Date;
          updatedAt?: Date;
        };
        update: Partial<BookOrderRecord>;
      }) {
        const existing = ordersByNumber.get(where.orderNumber);

        if (existing) {
          return Promise.resolve(
            storeOrder({
              ...existing,
              ...update,
              updatedAt: new Date(),
            }),
          );
        }

        return Promise.resolve(
          storeOrder({
            id: create.id ?? `book-order-${ordersByNumber.size + 1}`,
            createdAt: create.createdAt ?? new Date(),
            updatedAt: create.updatedAt ?? new Date(),
            ...create,
          }),
        );
      },
      findMany({
        where,
        include,
      }: {
        where?: { customerId?: string | null };
        include?: { draft?: { select: { title: boolean } } };
        orderBy?: unknown;
      }) {
        const items = [...ordersByNumber.values()]
          .filter((order) =>
            where?.customerId ? order.customerId === where.customerId : true,
          )
          .map((order) => ({
            ...order,
            draft: include?.draft
              ? order.draftId
                ? {
                    title:
                      draftsById.get(order.draftId)?.title ?? order.orderNumber,
                  }
                : null
              : undefined,
          }));

        return Promise.resolve(items);
      },
      findFirst({
        where,
        include,
      }: {
        where: {
          lookupCodeHash?: string | null;
          OR?: Array<{ orderUid?: string; orderNumber?: string }>;
        };
        include?: { draft?: { select: { title: boolean } } };
      }) {
        const item =
          [...ordersByNumber.values()].find((order) => {
            if (
              where.lookupCodeHash !== undefined &&
              order.lookupCodeHash !== where.lookupCodeHash
            ) {
              return false;
            }

            if (!where.OR || where.OR.length === 0) {
              return true;
            }

            return where.OR.some(
              (condition) =>
                (condition.orderUid
                  ? order.orderUid === condition.orderUid
                  : false) ||
                (condition.orderNumber
                  ? order.orderNumber === condition.orderNumber
                  : false),
            );
          }) ?? null;

        if (!item) {
          return Promise.resolve(null);
        }

        return Promise.resolve({
          ...item,
          draft: include?.draft
            ? item.draftId
              ? {
                  title:
                    draftsById.get(item.draftId)?.title ?? item.orderNumber,
                }
              : null
            : undefined,
        });
      },
      updateMany({
        where,
        data,
      }: {
        where: { guestSessionId?: string | null };
        data: Partial<BookOrderRecord>;
      }) {
        let count = 0;

        for (const order of ordersByNumber.values()) {
          if (
            where.guestSessionId &&
            order.guestSessionId !== where.guestSessionId
          ) {
            continue;
          }

          count += 1;
          storeOrder({
            ...order,
            ...data,
            updatedAt: new Date(),
          });
        }

        return Promise.resolve({ count });
      },
    },
    $queryRaw() {
      return Promise.resolve([{ ok: 1 }]);
    },
    __store: {
      accountsById,
      accountsByEmail,
      refreshSessionsById,
      refreshSessionIdsByHash,
      guestSessionsByBrowserKey,
      draftsById,
      draftsByBookUid,
      ordersByNumber,
    },
  };
}
