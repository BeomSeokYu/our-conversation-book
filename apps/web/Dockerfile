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
COPY apps/web/package.json apps/web/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN pnpm install --filter web... --frozen-lockfile

COPY apps/web apps/web
COPY packages/ui packages/ui

RUN pnpm --filter web build

WORKDIR /workspace/apps/web

EXPOSE 3000

CMD ["pnpm", "start", "--hostname", "0.0.0.0", "--port", "3000"]
