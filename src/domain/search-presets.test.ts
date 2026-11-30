import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseSearchPresets,
  saveSearchPreset,
  removeSearchPreset,
  mergeSearchPresets,
} from "./search-presets.ts";

const preset = {
  id: "first",
  name: "Reading",
  query: '  author:"Jane Austen"  ',
  topic: "All ideas",
  kind: "all",
  savedOnly: false,
  learning: "all",
  availability: "all",
  length: "all",
  sort: "relevance",
  includeHidden: false,
};

test("preset validation also works without String.isWellFormed", () => {
  const descriptor = Object.getOwnPropertyDescriptor(
    String.prototype,
    "isWellFormed",
  );
  assert.ok(descriptor);
  // Simulate older native engines; restore the exact descriptor below.
  // eslint-disable-next-line no-extend-native
  Object.defineProperty(String.prototype, "isWellFormed", {
    value: undefined,
    configurable: true,
  });
  try {
    assert.equal(parseSearchPresets([preset])[0].name, "Reading");
    assert.throws(() => parseSearchPresets([{ ...preset, name: "bad\ud800" }]));
  } finally {
    // eslint-disable-next-line no-extend-native
    Object.defineProperty(String.prototype, "isWellFormed", descriptor);
  }
});

test("parsing restores an explicit filter snapshot without changing private query text", () => {
  const input = [{ ...preset, name: " Reading " }];
  const parsed = parseSearchPresets(input);
  assert.deepEqual(parsed, [preset]);
  assert.notEqual(parsed, input);
  assert.notEqual(parsed[0], input[0]);
  input[0].query = "changed";
  assert.equal(parsed[0].query, '  author:"Jane Austen"  ');
});

test("invalid snapshots reject bounded text, malformed Unicode, syntax, enums and missing defaults", () => {
  const invalid = [
    { id: "bad_id" },
    { id: "a".repeat(81) },
    { name: " " },
    { name: "x".repeat(41) },
    { name: "bad\ud800" },
    { query: "x".repeat(501) },
    { query: "bad\udfff" },
    { query: '"private-secret' },
    { topic: "Unknown" },
    { kind: "video" },
    { savedOnly: 1 },
    { learning: "yes" },
    { availability: "read" },
    { length: "tiny" },
    { sort: "random" },
    { includeHidden: "no" },
    { query: undefined },
  ];
  for (const change of invalid) {
    assert.throws(
      () => parseSearchPresets([{ ...preset, ...change }]),
      /^Error: Invalid search presets\.$/,
    );
  }
  for (const sort of ["oldest", "newest"])
    assert.equal(parseSearchPresets([{ ...preset, sort }])[0].sort, sort);
  assert.equal(
    parseSearchPresets([
      { ...preset, name: "??".repeat(20), query: "x".repeat(500) },
    ])[0].query.length,
    500,
  );
});

test("unknown snapshots reject duplicate identities, oversized arrays and non-data properties without invoking getters", () => {
  let calls = 0;
  const getter = Object.defineProperty({ ...preset }, "query", {
    get() {
      calls += 1;
      return "secret";
    },
  });
  const arrayGetter = Object.defineProperty([], "0", {
    get() {
      calls += 1;
      return preset;
    },
  });
  const sparse = new Array(1);
  const unknown = [
    null,
    {},
    [getter],
    arrayGetter,
    sparse,
    [{ ...preset, results: ["private"] }],
    [{ ...preset, [Symbol("private")]: true }],
    [
      {
        ...preset,
        toJSON() {
          calls += 1;
          return preset;
        },
      },
    ],
    [preset, { ...preset, name: "Different" }],
    [preset, { ...preset, id: "different", name: "reading" }],
    Array.from({ length: 11 }, (_, i) => ({
      ...preset,
      id: `id-${i}`,
      name: `Name ${i}`,
    })),
    Object.assign([preset], { extra: true }),
  ];
  for (const input of unknown)
    assert.throws(
      () => parseSearchPresets(input),
      /^Error: Invalid search presets\.$/,
    );
  assert.equal(calls, 0);
});

test("saving snapshots all defaults, replaces stable IDs and keeps identical saves unchanged", () => {
  const saved = saveSearchPreset([], {
    id: "first",
    name: " Reading ",
    options: {},
  });
  assert.deepEqual(saved, [{ ...preset, query: "" }]);
  assert.equal(
    saveSearchPreset(saved, { id: "first", name: "Reading", options: {} }),
    saved,
  );
  const options = {
    query: '  title:"Private phrase"  ',
    topic: "Science",
    kind: "book" as const,
    savedOnly: true,
    learning: "unlearned" as const,
    availability: "try" as const,
    length: "long" as const,
    sort: "oldest" as const,
    includeHidden: true,
  };
  const changed = saveSearchPreset(saved, {
    id: "first",
    name: "Reading",
    options,
  });
  assert.deepEqual(changed, [{ id: "first", name: "Reading", ...options }]);
  options.query = "changed";
  assert.equal(changed[0].query, '  title:"Private phrase"  ');
  assert.equal(saved[0].query, "");
});

test("removing a preset preserves other snapshots and absent removal is unchanged", () => {
  const current = parseSearchPresets([
    preset,
    { ...preset, id: "second", name: "Other" },
  ]);
  assert.equal(removeSearchPreset(current, "absent"), current);
  assert.deepEqual(removeSearchPreset(current, "first"), [
    { ...preset, id: "second", name: "Other" },
  ]);
  assert.equal(current.length, 2);
});

test("merge retains current matching names and appends missing names in incoming order with detached snapshots", () => {
  const current = parseSearchPresets([preset]);
  const incoming = parseSearchPresets([
    { ...preset, id: "other", name: "READING" },
    { ...preset, id: "third", name: "Third", sort: "newest" },
    { ...preset, id: "fourth", name: "Fourth", query: "" },
  ]);
  assert.equal(mergeSearchPresets(current, incoming.slice(0, 1)), current);
  const merged = mergeSearchPresets(current, incoming);
  assert.deepEqual(merged, [preset, incoming[1], incoming[2]]);
  incoming[1].query = "changed";
  assert.equal(merged[1].query, preset.query);
  assert.equal(current.length, 1);
});

test("conflicting same-name payloads reject atomically without disclosing private text", () => {
  const current = parseSearchPresets([preset]);
  const incoming = parseSearchPresets([
    { ...preset, id: "new", name: "New" },
    { ...preset, id: "conflict", name: "READING", query: "private-secret" },
  ]);
  assert.throws(
    () => mergeSearchPresets(current, incoming),
    /^Error: Search presets have conflicting settings\. Keep both backups and resolve the conflict before merging\.$/,
  );
  assert.deepEqual(current, [preset]);
  assert.equal(incoming.length, 2);
});

test("merge rejects capacity overflow before publishing any addition", () => {
  const current = parseSearchPresets(
    Array.from({ length: 10 }, (_, i) => ({
      ...preset,
      id: `id-${i}`,
      name: `Name ${i}`,
    })),
  );
  const incoming = parseSearchPresets([{ ...preset, name: "Extra" }]);
  assert.throws(
    () => mergeSearchPresets(current, incoming),
    /^Error: Merging would exceed 10 search presets\.$/,
  );
  assert.equal(current.length, 10);
  assert.equal(incoming.length, 1);
  assert.throws(() =>
    saveSearchPreset(current, { id: "extra", name: "Extra", options: {} }),
  );
});

test("distinct names with colliding IDs receive deterministic collection-style import IDs", () => {
  const current = parseSearchPresets([
    preset,
    { ...preset, id: "import-1", name: "Reserved" },
  ]);
  const incoming = parseSearchPresets([
    { ...preset, name: "Second" },
    { ...preset, id: "import-2", name: "Third" },
  ]);
  const merged = mergeSearchPresets(current, incoming);
  assert.deepEqual(
    merged.map((item) => [item.id, item.name]),
    [
      ["first", "Reading"],
      ["import-1", "Reserved"],
      ["import-2", "Second"],
      ["import-3", "Third"],
    ],
  );
  assert.equal(mergeSearchPresets(merged, incoming), merged);
  assert.deepEqual(mergeSearchPresets(current, incoming), merged);
});
