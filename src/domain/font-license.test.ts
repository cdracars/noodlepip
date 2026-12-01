import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { test } from "node:test";
import notice from "./font-license.json" with { type: "json" };

test("the shipped readable notice matches the existing font and its complete unmodified license", async () => {
  const bytes = await readFile(
    new URL(
      "../../assets/fonts/AtkinsonHyperlegible-Regular.ttf",
      import.meta.url,
    ),
  );
  const text = await readFile(
    new URL("../../assets/fonts/AtkinsonHyperlegible-OFL.txt", import.meta.url),
    "utf8",
  );
  assert.equal(createHash("sha256").update(bytes).digest("hex"), notice.sha256);
  assert.equal(notice.notice, text);
  assert.match(
    notice.notice,
    /^Copyright 2020 Braille Institute of America, Inc\./,
  );
  assert.match(notice.notice, /SIL OPEN FONT LICENSE Version 1\.1/);
});
