import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const pilotBaselineBytes = 558_386;
// Owner approval of 768 KiB, 2026-12-04, in docs/spec/final-40-decisions.md.
const bundledLessonMediaBudgetBytes = 786_432;

function checkBudget(assets: readonly { file: string; bytes: number }[]) {
  let total = 0;
  for (const { file, bytes } of assets) {
    total += bytes;
    assert(
      total <= bundledLessonMediaBudgetBytes,
      `${file} puts bundled lesson media at ${total} bytes, over the ${bundledLessonMediaBudgetBytes}-byte budget (pilot baseline: ${pilotBaselineBytes} bytes).`,
    );
  }
  return total;
}

test("Metro's bundled lesson media stays within the approved byte budget", (t) => {
  // Inspect the build's actual static requires without evaluating media in Node.
  const registry = new URL("../ui/video-assets.ts", import.meta.url);
  const source = ts.createSourceFile(
    "video-assets.ts",
    readFileSync(registry, "utf8"),
    ts.ScriptTarget.Latest,
  );
  const declaration = source.statements
    .flatMap((statement) =>
      ts.isVariableStatement(statement)
        ? statement.declarationList.declarations
        : [],
    )
    .find(({ name }) => ts.isIdentifier(name) && name.text === "videoAssets");
  const map = declaration?.initializer;
  assert(map && ts.isSatisfiesExpression(map), "Expected the Metro asset map.");
  assert(ts.isObjectLiteralExpression(map.expression));

  const directory = new URL("../../assets/lessons/", registry);
  const media = new Map<string, URL>();
  for (const lesson of map.expression.properties) {
    assert(ts.isPropertyAssignment(lesson));
    assert(ts.isObjectLiteralExpression(lesson.initializer));
    for (const field of lesson.initializer.properties) {
      assert(ts.isPropertyAssignment(field));
      const call = field.initializer;
      assert(
        ts.isCallExpression(call) &&
          call.expression.getText(source) === "require",
      );
      const [path] = call.arguments;
      assert(call.arguments.length === 1 && path && ts.isStringLiteral(path));
      const url = new URL(path.text, registry);
      assert(url.href.startsWith(directory.href), `Unexpected asset: ${path.text}`);
      assert.match(url.pathname, /\.(mp4|png|vtt)$/);
      media.set(url.href, url);
    }
  }
  assert(media.size > 0, "Expected bundled lesson media.");
  const total = checkBudget(
    [...media.values()].map((url) => ({
      file: decodeURIComponent(url.pathname.slice(directory.pathname.length)),
      bytes: statSync(url).size,
    })),
  );
  t.diagnostic(
    `${total} bytes across ${media.size} files (pilot baseline: ${pilotBaselineBytes} bytes; approved budget: ${bundledLessonMediaBudgetBytes} bytes).`,
  );
});

test("the budget failure names the additional file that exceeds the cap", () => {
  assert.throws(
    () =>
      checkBudget([
        { file: "existing.mp4", bytes: bundledLessonMediaBudgetBytes },
        { file: "added-captions.vtt", bytes: 1 },
      ]),
    /added-captions\.vtt puts bundled lesson media at 786433 bytes, over the 786432-byte budget/,
  );
});
