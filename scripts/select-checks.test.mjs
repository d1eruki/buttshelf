import test from "node:test";
import assert from "node:assert/strict";
import { copyOnly } from "./select-checks.mjs";
test("Skip audit for ordinary copy only", () => {
  assert.ok(copyOnly({ hero: { title: "A" } }, { hero: { title: "B" } }));
  for (const key of ["metadata", "url", "href", "seo"])
    assert.equal(copyOnly({ [key]: "A" }, { [key]: "B" }), false);
  assert.equal(copyOnly({ a: "A" }, { a: "https://example.com" }), false);
  assert.equal(copyOnly({ a: "A" }, {}), false);
});
