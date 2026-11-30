import assert from "node:assert/strict";
import test from "node:test";
import { resolveFormattingLocale, resolveLocale } from "./locale.ts";

test("manual language overrides the device while system selects supported base language", () => {
  assert.equal(resolveLocale("en", "es-MX"), "en");
  assert.equal(resolveLocale("es", "en-US"), "es");
  assert.equal(resolveLocale("system", "es-MX"), "es");
  assert.equal(resolveLocale("system", "ES-es"), "es");
  assert.equal(resolveLocale("system", "en-GB"), "en");
});

test("unsupported, unavailable and malformed device locales fall back to English", () => {
  for (const locale of [
    undefined,
    null,
    "",
    "fr-FR",
    "es_fake",
    "es-",
    42,
    {},
  ]) {
    assert.equal(resolveLocale("system", locale), "en");
  }
});

test("formatting retains a supported system region even when navigation falls back to English", () => {
  assert.equal(resolveFormattingLocale("system", "fr-FR"), "fr-FR");
  assert.equal(resolveLocale("system", "fr-FR"), "en");
  assert.equal(resolveFormattingLocale("system", "es-MX"), "es-MX");
  assert.equal(resolveFormattingLocale("en", "es-MX"), "en");
  assert.equal(resolveFormattingLocale("es", "fr-FR"), "es");
  assert.equal(resolveFormattingLocale("system", "es_bad"), "en");
  assert.equal(resolveFormattingLocale("system", "zz-ZZ"), "en");
  assert.equal(resolveFormattingLocale("system", undefined), "en");
});
