import assert from "node:assert/strict";
import test from "node:test";
import { auditCheckFormats } from "./check-format-audit.ts";

test("a uniquely longest keyed option fails the format audit with its check and option IDs", () => {
  assert.deepEqual(
    auditCheckFormats([
      {
        id: "check-longest-fixture",
        correctOptionId: "b",
        options: [
          { id: "a", label: "Short" },
          { id: "b", label: "The noticeably longer keyed answer" },
          { id: "c", label: "Brief" },
        ],
      },
    ]),
    {
      checkedChecks: 1,
      passed: false,
      warnings: [
        {
          checkId: "check-longest-fixture",
          optionId: "b",
          cue: "unique-longest",
        },
      ],
    },
  );
});

test("shared punctuation and qualifiers and a tied longest option do not identify the key", () => {
  assert.deepEqual(
    auditCheckFormats([
      {
        id: "check-shared",
        correctOptionId: "a",
        options: [
          { id: "a", label: "May vary." },
          { id: "b", label: "Can vary." },
          { id: "c", label: "May grow." },
        ],
      },
    ]),
    { checkedChecks: 1, passed: true, warnings: [] },
  );
});

test("one keyed choice can carry several independent formatting warnings", () => {
  assert.deepEqual(
    auditCheckFormats([
      {
        id: "check-three-cues",
        correctOptionId: "b",
        options: [
          { id: "a", label: "No" },
          { id: "b", label: "It may vary." },
          { id: "c", label: "Yes" },
        ],
      },
    ]).warnings.map((item) => item.cue),
    ["unique-longest", "unique-qualifier", "unique-terminal-period"],
  );
});

test("length counts Unicode code points and lexical matches respect word boundaries", () => {
  assert.deepEqual(
    auditCheckFormats([
      {
        id: "check-unicode",
        correctOptionId: "a",
        options: [
          { id: "a", label: "😀😀" },
          { id: "b", label: "abcd" },
        ],
      },
      {
        id: "check-boundary",
        correctOptionId: "a",
        options: [
          { id: "a", label: "Mayflower" },
          { id: "b", label: "Longer alternate" },
        ],
      },
    ]),
    { checkedChecks: 2, passed: true, warnings: [] },
  );
});

test("an unresolvable answer key is an explicit audit error rather than a clean report", () => {
  assert.throws(
    () =>
      auditCheckFormats([
        {
          id: "check-bad-key",
          correctOptionId: "missing",
          options: [
            { id: "a", label: "First" },
            { id: "b", label: "Other" },
          ],
        },
      ]),
    /check-bad-key.*answer key/i,
  );
});

test("a terminal period unique to the keyed option is reported without changing its label", () => {
  const input = [
    {
      id: "check-period-fixture",
      correctOptionId: "c",
      options: [
        { id: "a", label: "A longer wrong option" },
        { id: "b", label: "Another wrong option" },
        { id: "c", label: "Yes.  " },
      ],
    },
  ];
  const before = JSON.stringify(input);
  assert.deepEqual(auditCheckFormats(input).warnings, [
    {
      checkId: "check-period-fixture",
      optionId: "c",
      cue: "unique-terminal-period",
    },
  ]);
  assert.equal(JSON.stringify(input), before);
});

test("a lexical qualifier unique to the keyed option is named for editorial review", () => {
  assert.deepEqual(
    auditCheckFormats([
      {
        id: "check-qualifier-fixture",
        correctOptionId: "a",
        options: [
          { id: "a", label: "May vary" },
          { id: "b", label: "Always one value" },
          { id: "c", label: "Never any change" },
        ],
      },
    ]).warnings,
    [
      {
        checkId: "check-qualifier-fixture",
        optionId: "a",
        cue: "unique-qualifier",
      },
    ],
  );
});
