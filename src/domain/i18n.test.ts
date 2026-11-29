import assert from "node:assert/strict";
import test from "node:test";
import { t, translateRuntime } from "./i18n.ts";

test("the English catalog resolves the four unchanged main navigation labels", () => {
  assert.equal(t("navigation.forYou"), "For you");
  assert.equal(t("navigation.explore"), "Explore");
  assert.equal(t("navigation.library"), "Library");
  assert.equal(t("navigation.review"), "Review");
});

test("named count interpolation resolves plain text with no hidden placeholder", () => {
  assert.equal(t("summary.savedIdeas", { count: 0 }), "Saved ideas: 0");
  assert.equal(t("summary.savedIdeas", { count: 12 }), "Saved ideas: 12");
});

test("unknown runtime keys and invalid interpolation produce a readable fallback without raw keys or metadata", () => {
  for (const key of [
    "missing.secret-key",
    "constructor",
    "__proto__",
    "",
    null,
    42,
  ])
    assert.equal(translateRuntime(key), "Text unavailable.");
  for (const params of [
    undefined,
    {},
    { count: "private" },
    { count: NaN },
    { count: Infinity },
    { count: {} },
  ])
    assert.equal(
      translateRuntime("summary.savedIdeas", params),
      "Text unavailable.",
    );
  assert.equal(
    translateRuntime("summary.savedIdeas", {
      count: 3,
      privateReflection: "never include",
    }),
    "Saved ideas: 3",
  );
});

test("navigation accessibility names have explicit catalog entries with unchanged English", () => {
  assert.equal(t("navigation.forYouAccessibility"), "For you");
  assert.equal(t("navigation.exploreAccessibility"), "Explore");
  assert.equal(t("navigation.libraryAccessibility"), "Library");
  assert.equal(t("navigation.reviewAccessibility"), "Review");
});

test("typed keys and required parameter types remain compile-time constraints", () => {
  // @ts-expect-error Unknown message keys must fail type checking.
  assert.equal(t("missing.key"), "Text unavailable.");
  // @ts-expect-error Count interpolation requires its named parameter.
  assert.equal(t("summary.savedIdeas"), "Text unavailable.");
  assert.equal(
    // @ts-expect-error A count must be a number, not arbitrary private text.
    t("summary.savedIdeas", { count: "private" }),
    "Text unavailable.",
  );
  // @ts-expect-error A navigation label accepts no interpolation parameters.
  assert.equal(t("navigation.forYou", { count: 2 }), "For you");
});
