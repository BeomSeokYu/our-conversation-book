import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { rootDir } from "../../scripts/task-helpers.mjs";

function read(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), "utf8");
}

test("PRD documents guest/member customer model and removes operator UI from MVP scope", () => {
  const prd = read(".taskmaster/docs/prd.md");

  assert.match(prd, /### `guest_customer`/);
  assert.match(prd, /### `member_customer`/);
  assert.match(prd, /orderNumber \+ lookupCode/);
  assert.match(prd, /\/orders\/lookup/);
  assert.match(prd, /\/account\/login/);
  assert.match(prd, /내 책/);
  assert.match(prd, /내 주문/);
  assert.match(prd, /내부 운영 도구 \/ 운영 콘솔/);
});

test("Task Master re-scopes customer history and guest lookup instead of operator MVP flows", () => {
  const tasks = read(".taskmaster/tasks/tasks.json");

  assert.match(tasks, /APP-005/);
  assert.match(tasks, /고객 계정 인증과 guest\/member ownership baseline 추가/);
  assert.match(tasks, /회원 히스토리와 비회원 주문 조회 UI 구축/);
  assert.match(tasks, /고객 주문 확인 read model과 guest lookup API 추가/);
  assert.match(tasks, /guest\/member customer 경로를 덮는 Playwright smoke 추가/);
  assert.match(tasks, /guest\/member demo script/);
  assert.doesNotMatch(tasks, /operator console이 사용할 주문 상태 조회 read model/);
});
