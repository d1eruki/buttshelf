import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { discoverStructure } from "@d1eruki/content-manifest/discovery";
import {
  parseSources,
  sourceFields,
  sourcePaths,
} from "@d1eruki/content-manifest/sources";

const structure = discoverStructure(process.cwd());
const sources = parseSources(
  sourcePaths.map((path) => readFileSync(path, "utf8")),
);

test("Nutrition and FAQ each have one group in page order", () => {
  const groups = structure.groups;
  for (const group of groups) {
    if (group.landmark === "footer") assert.equal(group.pagePath, undefined);
    else assert.equal(group.pagePath, "/");
  }
  const sections = groups.filter(
    (group) =>
      !group.landmark &&
      group.keys.some((key) => !group.metadata.includes(key)),
  );
  assert.equal(sections.length, 4);
  assert.ok(sections[0].keys.includes("ru.hero.title"));
  assert.deepEqual(
    sections.slice(1).map((group) => group.group),
    [
      sources.ru.editorNavigation.groups.gym,
      sources.ru.food.calculator.title.replace(/\s+/g, " "),
      sources.ru.faq.title,
    ],
  );
  for (const [i, name] of ["hero", "gym", "food", "faq"].entries()) {
    const owners = groups.filter((group) =>
      group.keys.some((key) => key.startsWith(`ru.${name}.`)),
    );
    assert.equal(owners.length, 1, name);
    assert.equal(owners[0], sections[i], name);
  }
  assert.ok(
    groups.some(
      (group) =>
        group.landmark === "footer" && group.keys.includes("ru.footer.top"),
    ),
  );
});

for (const language of ["ru", "en"]) {
  test(`${language}: metadata and exercise placement`, () => {
    const fields = sourceFields(sources, language, structure);
    const byKey = new Map(fields.map((f) => [f.key, f]));
    for (const key of [
      "hero.mascot",
      "gym.label",
      "gym.variants",
      "metadata.title",
    ])
      assert.equal(byKey.get(language + "." + key)?.category, "metadata", key);
    const images = fields.filter((field) => field.type === "image");
    assert.equal(images.length, 35);
    for (const image of images) {
      assert.equal(image.group, sources.ru.editorNavigation.groups.gym);
    }
  });
}
