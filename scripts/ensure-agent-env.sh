#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

if [ ! -f .env ]; then
  echo "[ensure] missing .env. Run: pnpm bootstrap:agent" >&2
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "[ensure] missing node_modules. Run: pnpm bootstrap:agent" >&2
  exit 1
fi

if ! find node_modules/.pnpm -maxdepth 1 -name '@prisma+client@*' | grep -q .; then
  echo "[ensure] Prisma client has not been generated. Run: pnpm db:generate" >&2
  exit 1
fi
