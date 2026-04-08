import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const rootDir = path.resolve(import.meta.dirname, "../..");
const fixtureIndexPath = path.join(rootDir, "fixtures", "index.json");

test("fixture index references deterministic synthetic assets", () => {
  assert.ok(fs.existsSync(fixtureIndexPath), "fixtures/index.json must exist");

  const fixtureIndex = JSON.parse(fs.readFileSync(fixtureIndexPath, "utf8"));
  const fixtures = fixtureIndex.fixtures ?? [];

  assert.equal(fixtureIndex.version, 1);
  assert.equal(fixtures.length, 2);
  assert.deepEqual(
    fixtures.map((fixture) => fixture.id),
    ["txt-only", "txt-photo"],
  );

  for (const fixture of fixtures) {
    const referencedPaths = [
      fixture.chatTxt,
      ...(fixture.photos ?? []),
      fixture.mockSummary,
      fixture.mockPagePlan,
    ];

    for (const relativePath of referencedPaths) {
      assert.match(relativePath, /^fixtures\//);
      assert.ok(
        fs.existsSync(path.join(rootDir, relativePath)),
        `Missing fixture asset: ${relativePath}`,
      );
    }
  }
});
