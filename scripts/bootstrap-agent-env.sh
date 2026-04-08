#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

echo "[bootstrap] enabling corepack"
corepack enable

if [ ! -f .env ]; then
  echo "[bootstrap] creating .env from .env.example"
  cp .env.example .env
fi

echo "[bootstrap] installing workspace dependencies"
pnpm install

echo "[bootstrap] generating Prisma client"
pnpm db:generate

echo "[bootstrap] agent environment is ready"
