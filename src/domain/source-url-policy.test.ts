import assert from "node:assert/strict";
import test from "node:test";
import {
  shareableSourceUrl,
  parseSourceAttachment,
} from "./personal-source.ts";

test("empty hostname labels cannot disguise local source destinations", () => {
  for (const url of [
    "https://localhost../",
    "https://router.local../",
    "https://example..org/",
  ]) {
    assert.equal(shareableSourceUrl(url), null);
    assert.throws(() => parseSourceAttachment({ url, label: null }));
  }
  assert.equal(
    shareableSourceUrl("https://example.org./chapter#part"),
    "https://example.org./chapter#part",
  );
});

test("common credential fragment parameters are refused while document anchors remain usable", () => {
  for (const url of [
    "https://example.org/#access_token=private-value",
    "https://example.org/#/callback?token=private-value",
    "https://example.org/#%61ccess_token=private-value",
  ]) {
    assert.equal(shareableSourceUrl(url), null);
    assert.throws(() => parseSourceAttachment({ url, label: null }));
  }
  assert.equal(
    shareableSourceUrl("https://example.org/chapter#password"),
    "https://example.org/chapter#password",
  );
});
