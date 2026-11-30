import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import {
  PackReferenceError,
  parseExternalCardReferences,
  mergeExternalCardReferences,
  parsePackVersionReferences,
  mergePackVersionReferences,
  parseRetiredCardReferences,
  mergeRetiredCardReferences,
} from "./pack-references.ts";

test("portable external labels are detached without claiming installed content", () => {
  const input = [
    { id: "pack:sample:card:first", title: "First", packTitle: "Sample" },
  ];
  const parsed = parseExternalCardReferences(input);
  assert.deepEqual(parsed, input);
  assert.notEqual(parsed, input);
  assert.notEqual(parsed[0], input[0]);
  input[0].title = "Changed";
  assert.equal(parsed[0].title, "First");
});

test("external labels reject unsafe records and getters without exposing input", () => {
  let hits = 0;
  const getter = {
    id: "pack:sample:card:first",
    packTitle: "Sample",
    get title() {
      hits++;
      return "secret";
    },
  };
  for (const value of [
    getter,
    {
      id: "pack:sample:card:first",
      title: "First",
      packTitle: "Sample",
      secret: "secret",
    },
    new Date(),
  ]) {
    assert.throws(
      () => parseExternalCardReferences([value]),
      (error: unknown) =>
        error instanceof PackReferenceError &&
        !error.message.includes("secret"),
    );
  }
  assert.equal(hits, 0);
});

test("external references accept 100 distinct entries and reject overflow or duplicate identity", () => {
  const entries = Array.from({ length: 100 }, (_, i) => ({
    id: `pack:sample:card:item-${i}`,
    title: `Item ${i}`,
    packTitle: "Sample",
  }));
  assert.equal(parseExternalCardReferences(entries).length, 100);
  assert.throws(
    () =>
      parseExternalCardReferences([
        ...entries,
        { ...entries[0], id: "pack:sample:card:extra" },
      ]),
    PackReferenceError,
  );
  assert.throws(
    () => parseExternalCardReferences([entries[0], entries[0]]),
    PackReferenceError,
  );
});

test("external labels require exact external card identities and bounded readable labels", () => {
  const good = {
    id: "pack:sample:card:first",
    title: "First",
    packTitle: "Sample",
  };
  for (const id of [
    "first",
    "personal-first",
    "pack:noodlepip-starter:card:first",
    "pack:sample:story:first",
    "pack:sample:check:first",
    "pack:personal:card:first",
    "pack:personal-test:card:first",
    "pack:sample:card:personal-first",
    "pack:sample:card:first:extra",
    "pack:con:card:first",
  ]) {
    assert.throws(
      () => parseExternalCardReferences([{ ...good, id }]),
      PackReferenceError,
    );
  }
  for (const key of ["title", "packTitle"]) {
    for (const value of [
      "",
      " ",
      "x".repeat(121),
      "line\nbreak",
      "bad\u0001",
      "\ud800",
    ]) {
      assert.throws(
        () => parseExternalCardReferences([{ ...good, [key]: value }]),
        PackReferenceError,
      );
    }
  }
  assert.equal(
    parseExternalCardReferences([{ ...good, title: "x".repeat(120) }])[0].title
      .length,
    120,
  );
});

test("external-label merge keeps current labels and appends new identities without mutating either side", () => {
  const current = [
    { id: "pack:a:card:first", title: "Current", packTitle: "A" },
  ];
  const incoming = [
    { ...current[0], title: "Incoming" },
    { id: "pack:b:card:first", title: "Other", packTitle: "B" },
  ];
  const result = mergeExternalCardReferences(current, incoming);
  assert.deepEqual(result, [current[0], incoming[1]]);
  assert.notEqual(result[0], current[0]);
  assert.equal(incoming[0].title, "Incoming");
  const full = Array.from({ length: 100 }, (_, i) => ({
    id: `pack:a:card:item-${i}`,
    title: "Item",
    packTitle: "A",
  }));
  assert.throws(
    () => mergeExternalCardReferences(full, incoming.slice(1)),
    PackReferenceError,
  );
});

test("version references preserve exact pack/version/digest while detaching records", () => {
  const input = [
    {
      packId: "noodlepip-starter",
      version: "1.0.0-preview.1+build.2",
      digest: "a".repeat(64),
    },
    { packId: "sample", version: "2.1.0", digest: "b".repeat(64) },
  ];
  const result = parsePackVersionReferences(input);
  assert.deepEqual(result, input);
  assert.notEqual(result[0], input[0]);
});

test("version ledgers validate pack IDs, SemVer and lowercase digests and count versions rather than packs", () => {
  const row = { packId: "sample", version: "1.0.0", digest: "a".repeat(64) };
  for (const packId of [
    "personal",
    "personal-test",
    "Sample",
    "con",
    "",
    "has:colon",
  ])
    assert.throws(
      () => parsePackVersionReferences([{ ...row, packId }]),
      PackReferenceError,
    );
  for (const version of ["", "1", "01.0.0", "1.0.0-01", "1.0.0\n"])
    assert.throws(
      () => parsePackVersionReferences([{ ...row, version }]),
      PackReferenceError,
    );
  for (const digest of [
    "",
    "A".repeat(64),
    "g".repeat(64),
    "a".repeat(63),
    "a".repeat(65),
  ])
    assert.throws(
      () => parsePackVersionReferences([{ ...row, digest }]),
      PackReferenceError,
    );
  const full = Array.from({ length: 100 }, (_, i) => ({
    ...row,
    version: `1.0.${i}`,
  }));
  assert.equal(parsePackVersionReferences(full).length, 100);
  assert.throws(
    () => parsePackVersionReferences([...full, { ...row, version: "1.0.100" }]),
    PackReferenceError,
  );
  assert.throws(
    () => parsePackVersionReferences([row, row]),
    PackReferenceError,
  );
});

test("version merge rejects reused versions with different bytes and never drops prior versions", () => {
  const first = { packId: "sample", version: "1.0.0", digest: "a".repeat(64) };
  const next = { ...first, version: "1.1.0", digest: "b".repeat(64) };
  assert.deepEqual(mergePackVersionReferences([first], [first, next]), [
    first,
    next,
  ]);
  assert.throws(
    () =>
      mergePackVersionReferences(
        [first],
        [{ ...first, digest: "c".repeat(64) }],
      ),
    PackReferenceError,
  );
  const full = Array.from({ length: 100 }, (_, i) => ({
    ...first,
    version: `1.0.${i}`,
  }));
  assert.equal(mergePackVersionReferences(full, [first]).length, 100);
  assert.throws(
    () => mergePackVersionReferences(full, [next]),
    PackReferenceError,
  );
});

test("portable retirement metadata retains explicit reasons and replacements without moving a card reference", () => {
  const input = [
    {
      ideaId: ideas[0].id,
      title: "Earlier title",
      reason: "Superseded explanation.\nKeep your notes.",
      retirementRevision: 2,
      replacement: "pack:sample:card:replacement",
    },
    {
      ideaId: "pack:sample:card:earlier",
      title: "Earlier external",
      reason: "Retired",
      retirementRevision: 3,
      replacement: null,
    },
  ];
  const parsed = parseRetiredCardReferences(input);
  assert.deepEqual(parsed, input);
  assert.notEqual(parsed[0], input[0]);
  input[0].reason = "Changed";
  assert.equal(parsed[0].reason, "Superseded explanation.\nKeep your notes.");
});

test("retirement metadata requires actual bundled or qualified external card identity and bounded explicit retirement", () => {
  const row = {
    ideaId: ideas[0].id,
    title: "Earlier title",
    reason: "Retired",
    retirementRevision: 2,
    replacement: null,
  };
  for (const ideaId of [
    "unknown-bundled",
    "personal-first",
    "pack:sample:story:first",
    "pack:sample:check:first",
    "pack:noodlepip-starter:card:first",
  ])
    assert.throws(
      () => parseRetiredCardReferences([{ ...row, ideaId }]),
      PackReferenceError,
    );
  for (const replacement of [
    "unknown-bundled",
    "personal-first",
    "pack:sample:story:first",
  ])
    assert.throws(
      () => parseRetiredCardReferences([{ ...row, replacement }]),
      PackReferenceError,
    );
  for (const retirementRevision of [
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])
    assert.throws(
      () => parseRetiredCardReferences([{ ...row, retirementRevision }]),
      PackReferenceError,
    );
  for (const reason of ["", " ", "x".repeat(1001), "\ud800", "bad\u0001"])
    assert.throws(
      () => parseRetiredCardReferences([{ ...row, reason }]),
      PackReferenceError,
    );
  assert.throws(
    () => parseRetiredCardReferences([{ ...row, title: "x".repeat(121) }]),
    PackReferenceError,
  );
  assert.equal(
    parseRetiredCardReferences([
      {
        ...row,
        replacement: ideas[1].id,
        retirementRevision: Number.MAX_SAFE_INTEGER,
        reason: "x".repeat(1000),
      },
    ])[0].reason.length,
    1000,
  );
  assert.throws(
    () => parseRetiredCardReferences([row, row]),
    PackReferenceError,
  );
});

test("retirement merge selects newer explicit metadata and refuses conflicting reused retirement revisions", () => {
  const first = {
    ideaId: "pack:sample:card:first",
    title: "Earlier",
    reason: "Old reason",
    retirementRevision: 2,
    replacement: null,
  };
  const newer = { ...first, reason: "New reason", retirementRevision: 3 };
  assert.deepEqual(mergeRetiredCardReferences([first], [newer]), [newer]);
  assert.deepEqual(mergeRetiredCardReferences([newer], [first]), [newer]);
  assert.deepEqual(mergeRetiredCardReferences([first], [first]), [first]);
  for (const changed of [
    { ...first, reason: "Other reason" },
    { ...first, title: "Other title" },
    { ...first, replacement: ideas[0].id },
  ])
    assert.throws(
      () => mergeRetiredCardReferences([first], [changed]),
      PackReferenceError,
    );
  const full = Array.from({ length: 100 }, (_, i) => ({
    ...first,
    ideaId: `pack:sample:card:item-${i}`,
  }));
  assert.equal(parseRetiredCardReferences(full).length, 100);
  assert.throws(
    () => parseRetiredCardReferences([...full, first]),
    PackReferenceError,
  );
  assert.throws(
    () => mergeRetiredCardReferences(full, [first]),
    PackReferenceError,
  );
});

test("version digest rejects a trailing line ending instead of accepting a 64-character prefix", () => {
  assert.throws(
    () =>
      parsePackVersionReferences([
        { packId: "sample", version: "1.0.0", digest: "a".repeat(64) + "\n" },
      ]),
    PackReferenceError,
  );
});

test("all parsers reject accessor elements, extra array properties, holes and hostile proxies without invoking getters", () => {
  let hits = 0;
  for (const parse of [
    parseExternalCardReferences,
    parsePackVersionReferences,
    parseRetiredCardReferences,
  ]) {
    const accessor: unknown[] = [];
    Object.defineProperty(accessor, "0", {
      get() {
        hits++;
        return {};
      },
      enumerable: true,
    });
    const extra: unknown[] = [];
    Object.defineProperty(extra, "secret", {
      value: "secret",
      enumerable: true,
    });
    const hostile = new Proxy([], {
      getOwnPropertyDescriptor() {
        throw new Error("secret");
      },
    });
    for (const value of [null, {}, new Array(1), accessor, extra, hostile]) {
      assert.throws(
        () => parse(value),
        (error: unknown) =>
          error instanceof PackReferenceError &&
          !error.message.includes("secret"),
      );
    }
    assert.deepEqual(parse([]), []);
  }
  assert.equal(hits, 0);
});

test("all row parsers refuse symbol, hidden, inherited and accessor fields and sanitize proxy failures", () => {
  let hits = 0;
  const cases: {
    parse: (input: unknown) => unknown;
    row: Record<string, unknown>;
    key: string;
  }[] = [
    {
      parse: parseExternalCardReferences,
      row: {
        id: "pack:sample:card:first",
        title: "First",
        packTitle: "Sample",
      },
      key: "title",
    },
    {
      parse: parsePackVersionReferences,
      row: { packId: "sample", version: "1.0.0", digest: "a".repeat(64) },
      key: "digest",
    },
    {
      parse: parseRetiredCardReferences,
      row: {
        ideaId: ideas[0].id,
        title: "Earlier",
        reason: "Retired",
        retirementRevision: 2,
        replacement: null,
      },
      key: "reason",
    },
  ];
  for (const { parse, row, key } of cases) {
    const getter = { ...row };
    Object.defineProperty(getter, key, {
      get() {
        hits++;
        return "secret";
      },
      enumerable: true,
    });
    const hidden = { ...row };
    Object.defineProperty(hidden, key, { value: row[key], enumerable: false });
    const symbol = { ...row, [Symbol("secret")]: "secret" };
    const inherited = Object.create(row);
    const hostile = new Proxy(row, {
      ownKeys() {
        throw new Error("secret");
      },
    });
    for (const value of [
      getter,
      hidden,
      symbol,
      inherited,
      hostile,
      { ...row, secret: "secret" },
    ]) {
      assert.throws(
        () => parse([value]),
        (error: unknown) =>
          error instanceof PackReferenceError &&
          !error.message.includes("secret"),
      );
    }
  }
  assert.equal(hits, 0);
});
