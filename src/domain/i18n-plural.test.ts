import assert from "node:assert/strict";
import test from "node:test";
import { formatCount } from "./i18n-plural.ts";

const ideaForms = { one: "{count} idea", other: "{count} ideas" };

test("English shows the singular form for 1 and the plural form for 2", () => {
  assert.equal(formatCount(1, ideaForms), "1 idea");
  assert.equal(formatCount(2, ideaForms), "2 ideas");
});

test("Polish selects its few and many forms from the supplied phrases", () => {
  const cardForms = {
    one: "{count} karta",
    few: "{count} karty",
    many: "{count} kart",
    other: "{count} karty",
  };
  assert.equal(formatCount(1, cardForms, "pl"), "1 karta");
  assert.equal(formatCount(2, cardForms, "pl"), "2 karty");
  assert.equal(formatCount(5, cardForms, "pl"), "5 kart");
  assert.equal(formatCount(12, cardForms, "pl"), "12 kart");
  assert.equal(formatCount(22, cardForms, "pl"), "22 karty");
});

// Characterization (written after the Intl-backed slice was already green): pins the Arabic categories.
test("Arabic resolves zero, two, few, many and other categories", () => {
  const forms = {
    zero: "{count} zero",
    one: "{count} one",
    two: "{count} two",
    few: "{count} few",
    many: "{count} many",
    other: "{count} other",
  };
  assert.equal(formatCount(0, forms, "ar"), "0 zero");
  assert.equal(formatCount(1, forms, "ar"), "1 one");
  assert.equal(formatCount(2, forms, "ar"), "2 two");
  assert.equal(formatCount(3, forms, "ar"), "3 few");
  assert.equal(formatCount(11, forms, "ar"), "11 many");
  assert.equal(formatCount(100, forms, "ar"), "100 other");
});

test("without Intl.PluralRules, the English fallback is explicit for every locale", () => {
  const rules = Reflect.getOwnPropertyDescriptor(Intl, "PluralRules");
  Reflect.defineProperty(Intl, "PluralRules", {
    value: undefined,
    configurable: true,
    writable: true,
  });
  try {
    assert.equal(formatCount(1, ideaForms), "1 idea");
    assert.equal(formatCount(2, ideaForms), "2 ideas");
    assert.equal(
      formatCount(
        1,
        { one: "{count} singular", other: "{count} fallback" },
        "pl",
      ),
      "1 singular",
    );
    assert.equal(
      formatCount(
        5,
        { one: "{count} singular", other: "{count} fallback" },
        "pl",
      ),
      "5 fallback",
    );
  } finally {
    if (rules) Reflect.defineProperty(Intl, "PluralRules", rules);
  }
});

// Characterization: a category with no supplied phrase uses the universal `other` form.
test("a missing category phrase falls back to the other form", () => {
  const arabicWithoutFew = { one: "{count} one", other: "{count} other" };
  assert.equal(formatCount(3, arabicWithoutFew, "ar"), "3 other");
});

test("counts must be non-negative safe integers and are never rounded into a label", () => {
  for (const count of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])
    assert.throws(() => formatCount(count, ideaForms), RangeError);
  assert.equal(formatCount(1000, ideaForms), "1000 ideas");
});
