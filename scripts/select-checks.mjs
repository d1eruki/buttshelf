import { execFileSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
export function copyOnly(before, after, key = "") {
  if (isDeepStrictEqual(before, after)) return true;
  if (/metadata|seo|url|href|link|path/i.test(key)) return false;
  if (typeof before === "string" && typeof after === "string")
    return !/https?:|www\.|<[^>]+>/i.test(before + after);
  if (
    !before ||
    !after ||
    typeof before !== "object" ||
    typeof after !== "object" ||
    Array.isArray(before) !== Array.isArray(after)
  )
    return false;
  return (
    Object.keys(before).length === Object.keys(after).length &&
    Object.keys(before).every(
      (k) => Object.hasOwn(after, k) && copyOnly(before[k], after[k], k),
    )
  );
}
export function compareRevisions(base) {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  try {
    const paths = git("diff", "--name-only", "-z", base, "HEAD")
      .split("\0")
      .filter(Boolean);
    const onlyText =
      paths.length > 0 &&
      paths.every(
        (path) =>
          /^src\/locales\/(ru|en)\.json$/.test(path) &&
          copyOnly(
            ...[base, "HEAD"].map((ref) =>
              JSON.parse(git("show", ref + ":" + path)),
            ),
          ),
      );
    return { lighthouse: !onlyText };
  } catch {
    return { lighthouse: true };
  }
}
