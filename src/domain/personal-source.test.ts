import assert from "node:assert/strict";
import test from "node:test";
import { parseSourceAttachment } from "./personal-source.ts";

test("personal source attachments keep a public HTTPS citation and optional label", () => {
  assert.equal(parseSourceAttachment(null), null);
  assert.equal(parseSourceAttachment(undefined), null);
  assert.deepEqual(
    parseSourceAttachment({
      url: "https://example.org/guide?chapter=2#notes",
      label: " Guide ",
    }),
    { url: "https://example.org/guide?chapter=2#notes", label: "Guide" },
  );
  assert.deepEqual(parseSourceAttachment({ url: "https://example.org/" }), {
    url: "https://example.org/",
    label: null,
  });
});

test("invalid source attachments reject without reading accessors", () => {
  let getterCalls = 0;
  const accessor = Object.defineProperty({}, "url", {
    enumerable: true,
    get() {
      getterCalls++;
      return "https://example.org/";
    },
  });
  for (const value of [
    "https://example.org/",
    [],
    {},
    accessor,
    { url: "http://example.org/" },
    { url: "https://user:pass@example.org/" },
    { url: "https://example.org:443/" },
    { url: "https:example.org:443/" },
    { url: "https://127.0.0.1/" },
    { url: "https://[::1]/" },
    { url: "https://router.lan/" },
    { url: "https://example.org/?access_token=private" },
    { url: "https://example.org/", label: " " },
    { url: "https://example.org/", label: "x".repeat(121) },
    { url: "https://example.org/", label: "\ud800" },
    { url: "https://example.org/", extra: true },
    { url: "https://example.org/" + "x".repeat(2048) },
  ])
    assert.throws(() => parseSourceAttachment(value), /HTTPS source URL/);
  assert.equal(getterCalls, 0);
  assert.equal(
    parseSourceAttachment({ url: "https://example.org/" + "x".repeat(2028) })
      ?.url.length,
    2048,
  );
  assert.equal(
    parseSourceAttachment({
      url: "https://example.org/",
      label: "x".repeat(120),
    })?.label?.length,
    120,
  );
});
