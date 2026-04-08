FROM node:24-alpine

WORKDIR /workspace

ENV PNPM_HOME="/pnpm"
ENV PNPM_STORE_DIR="/tmp/pnpm-store"
ENV PATH="$PNPM_HOME:$PATH"
ENV SKIP_HOOKS=1

RUN mkdir -p "$PNPM_HOME" "$PNPM_STORE_DIR" \
  && npm install -g pnpm@10.26.1 \
  && pnpm config set store-dir "$PNPM_STORE_DIR"

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY scripts/install-hooks.mjs scripts/install-hooks.mjs
COPY apps/api/package.json apps/api/package.json

RUN pnpm install --filter api... --frozen-lockfile

COPY apps/api apps/api

RUN pnpm --filter api prisma:generate && pnpm --filter api build

WORKDIR /workspace/apps/api

EXPOSE 4000

CMD ["sh", "-c", "pnpm prisma:generate && pnpm prisma:push && pnpm start:prod"]
