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

WEB_URL="http://localhost:${WEB_PORT:-3000}"
API_URL="http://localhost:${API_PORT:-4000}/api/health"
LOG_DIR="$ROOT_DIR/.taskmaster/tmp"
LOG_FILE="$LOG_DIR/smoke-quick.log"
DEV_PID=""

cleanup() {
  if [ -n "$DEV_PID" ] && kill -0 "$DEV_PID" >/dev/null 2>&1; then
    pkill -TERM -P "$DEV_PID" >/dev/null 2>&1 || true
    kill "$DEV_PID" >/dev/null 2>&1 || true
    wait "$DEV_PID" >/dev/null 2>&1 || true
  fi
}

print_diagnostics() {
  if [ -f "$LOG_FILE" ]; then
    echo "[smoke] recent dev log" >&2
    tail -n 120 "$LOG_FILE" >&2 || true
  fi
}

wait_for_url() {
  local label="$1"
  local url="$2"

  echo "[smoke] waiting for ${label}: ${url}"

  for attempt in $(seq 1 40); do
    if curl --fail --silent "$url" >/dev/null; then
      echo "[smoke] ${label} responded after ${attempt} attempt(s)"
      return 0
    fi

    if [ -n "$DEV_PID" ] && ! kill -0 "$DEV_PID" >/dev/null 2>&1; then
      echo "[smoke] local dev server exited before ${label} became ready" >&2
      print_diagnostics
      return 1
    fi

    echo "[smoke] ${label} not ready yet (${attempt}/40)"
    sleep 2
  done

  echo "[smoke] timed out waiting for ${label}: ${url}" >&2
  print_diagnostics
  return 1
}

trap cleanup EXIT

mkdir -p "$LOG_DIR"

if curl --fail --silent "$API_URL" >/dev/null && curl --fail --silent "$WEB_URL" >/dev/null; then
  echo "[smoke] reusing existing local services"
else
  echo "[smoke] starting local dev servers"
  : >"$LOG_FILE"
  pnpm dev >"$LOG_FILE" 2>&1 &
  DEV_PID=$!
fi

wait_for_url "api health" "$API_URL"
wait_for_url "web app" "$WEB_URL"

API_PAYLOAD="$(curl --fail --silent "$API_URL")"
WEB_PAYLOAD="$(curl --fail --silent "$WEB_URL")"

if ! printf '%s' "$API_PAYLOAD" | grep -q "our-conversation-book-api"; then
  echo "[smoke] api health payload did not contain the expected service marker" >&2
  print_diagnostics
  exit 1
fi

if ! printf '%s' "$WEB_PAYLOAD" | grep -Eq "대화를 한 권의 책으로 남겨보세요|우리의 대화책"; then
  echo "[smoke] web payload did not contain the expected landing page heading" >&2
  print_diagnostics
  exit 1
fi

node ./scripts/verification-state.mjs record smoke

echo "[smoke] local smoke responded successfully"
