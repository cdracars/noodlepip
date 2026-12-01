import assert from "node:assert/strict";
import test from "node:test";
import {
  acquireImageExport,
  assertImageExportSize,
  imageExportLimitBytes,
  imageExportBase64Size,
} from "./image-cache.ts";

test("one raster export holds admission until its lease is released", () => {
  const release = acquireImageExport();
  assert.throws(acquireImageExport, /already/i);
  release();
  const next = acquireImageExport();
  release(); // An old release cannot unlock a newer operation.
  assert.throws(acquireImageExport, /already/i);
  next();
});

test("encoded image admission includes the exact ceiling and rejects invalid sizes", () => {
  assert.doesNotThrow(() => assertImageExportSize(imageExportLimitBytes));
  for (const size of [0, -1, NaN, Infinity, 1.5, imageExportLimitBytes + 1])
    assert.throws(() => assertImageExportSize(size));
});

test("base64 admission counts decoded bytes before writing and rejects malformed input", () => {
  assert.equal(imageExportBase64Size("iVBORw0KGgo="), 8);
  const encoded = Buffer.alloc(imageExportLimitBytes);
  Buffer.from("iVBORw0KGgo=", "base64").copy(encoded);
  assert.equal(
    imageExportBase64Size(encoded.toString("base64")),
    imageExportLimitBytes,
  );
  assert.throws(() =>
    imageExportBase64Size(
      Buffer.concat([encoded, Buffer.of(0)]).toString("base64"),
    ),
  );
  for (const value of [
    "",
    "AAAA",
    "iVBORw0KGgo?",
    "iVBORw0KGgo=AAAA",
    "iVBORw0KGgp=",
  ])
    assert.throws(() => imageExportBase64Size(value));
});
