#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

./scripts/verify-fast.sh
pnpm build
pnpm test:e2e
node ./scripts/verification-state.mjs record verify
