#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

if [ ! -f .env ]; then
  cp .env.example .env
fi

set -a
. ./.env
set +a

cleanup() {
  docker compose down -v >/dev/null 2>&1 || true
}

print_diagnostics() {
  echo "[smoke:compose] docker compose status" >&2
  docker compose ps >&2 || true
  echo "[smoke:compose] recent service logs" >&2
  docker compose logs --no-color --tail=120 api web db >&2 || true
}

wait_for_url() {
  local label="$1"
  local url="$2"

  echo "[smoke:compose] waiting for ${label}: ${url}"

  for attempt in $(seq 1 40); do
    if curl --fail --silent "$url" >/dev/null; then
      echo "[smoke:compose] ${label} responded after ${attempt} attempt(s)"
      return 0
    fi

    echo "[smoke:compose] ${label} not ready yet (${attempt}/40)"
    sleep 2
  done

  echo "[smoke:compose] timed out waiting for ${label}: ${url}" >&2
  print_diagnostics
  return 1
}

trap cleanup EXIT

echo "[smoke:compose] starting docker compose services"
docker compose up --build -d

wait_for_url "api health" "http://localhost:${API_PORT:-4000}/api/health"
wait_for_url "web app" "http://localhost:${WEB_PORT:-3000}"

curl --fail --silent "http://localhost:${API_PORT:-4000}/api/health" | sed -n '1,1p'
curl --fail --silent "http://localhost:${WEB_PORT:-3000}" >/dev/null

node ./scripts/verification-state.mjs record smoke-compose

echo "[smoke:compose] compose services responded successfully"
