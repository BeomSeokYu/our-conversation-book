#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

TASK_ID="${1:-}"

if [ -z "$TASK_ID" ]; then
  echo "Usage: ./scripts/start-task-branch.sh <TASK_ID>" >&2
  exit 1
fi

BRANCH_NAME="$(node ./scripts/taskmaster.mjs branch "$TASK_ID")"

if git show-ref --verify --quiet "refs/heads/$BRANCH_NAME"; then
  git switch "$BRANCH_NAME"
else
  git switch -c "$BRANCH_NAME"
fi

node ./scripts/taskmaster.mjs start "$TASK_ID"
