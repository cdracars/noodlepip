import assert from "node:assert/strict";
import test from "node:test";
import { createTranslator, t } from "./i18n.ts";

test("factory translators retain the typed key and named parameter contract", () => {
  const translated = createTranslator({});
  // @ts-expect-error Unknown keys cannot cross the typed application seam.
  assert.equal(translated.t("private.unknown"), "Text unavailable.");
  // @ts-expect-error A named count is required.
  assert.equal(translated.t("summary.savedIdeas"), "Text unavailable.");
  assert.equal(
    // @ts-expect-error A named count must be numeric.
    translated.t("summary.savedIdeas", { count: "private" }),
    "Text unavailable.",
  );
  // @ts-expect-error Navigation labels do not accept interpolation arguments.
  assert.equal(translated.t("navigation.forYou", { count: 1 }), "For you");
});

test("an explicitly supplied catalog translates without changing the English default", () => {
  const translated = createTranslator({ "navigation.forYou": "Fixture feed" });
  assert.equal(translated.t("navigation.forYou"), "Fixture feed");
  assert.equal(t("navigation.forYou"), "For you");
});

test("untrusted catalogs and parameters cannot execute getters or break the readable boundary", () => {
  let getterReads = 0;
  const catalog = Object.defineProperty({}, "navigation.forYou", {
    get() {
      getterReads++;
      return "private-value";
    },
  });
  assert.equal(createTranslator(catalog).t("navigation.forYou"), "For you");
  const hostile = new Proxy(
    {},
    {
      getOwnPropertyDescriptor() {
        throw new Error("private-value");
      },
    },
  );
  const translated = createTranslator(hostile, {
    development: true,
    warn() {
      throw new Error("logger failed");
    },
  });
  assert.equal(translated.t("navigation.forYou"), "For you");
  const params = Object.defineProperty({}, "count", {
    get() {
      getterReads++;
      return 1;
    },
  });
  assert.equal(
    translated.translateRuntime("summary.savedIdeas", params),
    "Text unavailable.",
  );
  assert.equal(getterReads, 0);
  const inherited = createTranslator(
    Object.create({ "navigation.forYou": "Inherited" }),
  );
  assert.equal(inherited.t("navigation.forYou"), "For you");
});

test("development warnings are bounded per translator and never contain unknown keys or parameter values", () => {
  const warnings: string[] = [];
  const options = {
    development: true,
    warn: (message: string) => warnings.push(message),
  };
  const translated = createTranslator({}, options);
  for (let index = 0; index < 3; index++) {
    translated.t("summary.savedIdeas", { count: 987654 });
    translated.translateRuntime(`private-key-${index}`, {
      privateText: "private-value",
    });
  }
  assert.equal(warnings.length, 2);
  assert.match(warnings.join(" "), /summary.savedIdeas/);
  assert.doesNotMatch(warnings.join(" "), /987654|private-key|private-value/);
  createTranslator({}, options).t("summary.savedIdeas", { count: 1 });
  assert.equal(warnings.length, 3);
  createTranslator({}, { ...options, development: false }).t(
    "navigation.forYou",
  );
  createTranslator({}, { warn: options.warn }).t("navigation.forYou");
  assert.equal(warnings.length, 3);
  createTranslator({ "navigation.forYou": "Fixture feed" }, options).t(
    "navigation.forYou",
  );
  assert.equal(warnings.length, 3);
});

test("translation placeholders preserve required names and reject malformed or invented parameters", () => {
  for (const template of [
    "Fixture saved",
    "Fixture: {total}",
    "Fixture: {count} {secret}",
    "Fixture: {count",
    "Fixture: {{count}}",
    "Fixture: { count }",
    "Fixture: {count} }",
  ]) {
    const translated = createTranslator({ "summary.savedIdeas": template });
    assert.equal(
      translated.t("summary.savedIdeas", { count: 3 }),
      "Saved ideas: 3",
    );
  }
  const translated = createTranslator({
    "summary.savedIdeas": "Fixture: {count} / {count}",
    "navigation.forYou": "Fixture {secret}",
  });
  assert.equal(
    translated.t("summary.savedIdeas", { count: 3 }),
    "Fixture: 3 / 3",
  );
  assert.equal(translated.t("navigation.forYou"), "For you");
});

test("missing, blank and nonstring translations resolve English with parameters before unavailable", () => {
  for (const catalog of [
    undefined,
    null,
    {},
    { "summary.savedIdeas": " " },
    { "summary.savedIdeas": 7 },
  ]) {
    const translated = createTranslator(catalog);
    assert.equal(
      translated.t("summary.savedIdeas", { count: 12 }),
      "Saved ideas: 12",
    );
    assert.equal(
      translated.translateRuntime("summary.savedIdeas", { count: "private" }),
      "Text unavailable.",
    );
    assert.equal(
      translated.translateRuntime("private.unknown"),
      "Text unavailable.",
    );
  }
});
