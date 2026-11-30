import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { checks } from "./checks.ts";
import {
  CorrectionError,
  buildCorrectionRegister,
  correctionReport,
  parseCorrectionEntry,
  reviewFlagsFor,
  seedCorrections,
} from "./corrections.ts";

// Real catalog IDs. Release B's Wright card has one check; the webarch card is unaffected by it.
const catalog = { cards: ideas, checks };
const WRIGHT = "discovery-b-wright-december-flights";
const WRIGHT_CHECK = "check-b-wright-december-flights";
const WEBARCH = "discovery-b-webarch-orthogonal-errors";
const WEBARCH_CHECK = "check-b-webarch-orthogonal-errors";

const entry = (overrides: Record<string, unknown> = {}) => ({
  id: "corr-fixture-entry",
  date: "2026-11-29",
  cardIds: [WRIGHT],
  checkIds: [WRIGHT_CHECK],
  changeType: "wording",
  reviewerRole: "editor",
  invalidatesReview: false,
  ...overrides,
});

const factual = (overrides: Record<string, unknown> = {}) =>
  entry({
    id: "corr-fixture-factual",
    changeType: "factual",
    invalidatesReview: true,
    ...overrides,
  });

// Reflection rows are structurally the same as the library's review rows (keyed by card).
const reflections = [
  { ideaId: WRIGHT, reflection: "My note about the flight." },
  { ideaId: WEBARCH, reflection: "A separate note." },
  { ideaId: WRIGHT, reflection: "   " },
];

function errorCodeOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    assert(
      error instanceof CorrectionError,
      `expected CorrectionError, got ${String(error)}`,
    );
    return error.code;
  }
  assert.fail("expected a CorrectionError");
}

test("a wording correction parses into a typed entry that does not invalidate review", () => {
  const parsed = parseCorrectionEntry(entry(), catalog);
  assert.equal(parsed.id, "corr-fixture-entry");
  assert.equal(parsed.changeType, "wording");
  assert.equal(parsed.invalidatesReview, false);
});

test("a factual correction flags its listed check and affected reflection, not unaffected checks", () => {
  const register = buildCorrectionRegister([factual()], catalog);
  assert.deepEqual(reviewFlagsFor(register, reflections), [
    {
      kind: "check",
      id: WRIGHT_CHECK,
      correctionId: "corr-fixture-factual",
      changeType: "factual",
    },
    {
      kind: "reflection",
      id: WRIGHT,
      correctionId: "corr-fixture-factual",
      changeType: "factual",
    },
  ]);
  assert(
    !reviewFlagsFor(register, reflections).some(
      (flag) => flag.id === WEBARCH_CHECK,
    ),
  );
});

test("a source correction flags review like a factual one", () => {
  const register = buildCorrectionRegister(
    [factual({ id: "corr-fixture-source", changeType: "source" })],
    catalog,
  );
  assert.equal(reviewFlagsFor(register, reflections).length, 2);
});

test("a wording correction changes text without flagging any review", () => {
  const register = buildCorrectionRegister([entry()], catalog);
  assert.deepEqual(reviewFlagsFor(register, reflections), []);
});

test("a retirement is recorded but does not flag review in this rule set", () => {
  const register = buildCorrectionRegister(
    [entry({ id: "corr-fixture-retire", changeType: "retirement" })],
    catalog,
  );
  assert.deepEqual(reviewFlagsFor(register, reflections), []);
});

test("an entry naming an unknown card is rejected with a named error", () => {
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(
        entry({ cardIds: ["discovery-b-no-such-card"], checkIds: [] }),
        catalog,
      ),
    ),
    "unknown-card",
  );
});

test("an unknown check and a check on another card are rejected", () => {
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(
        entry({ checkIds: ["check-b-no-such-check"] }),
        catalog,
      ),
    ),
    "unknown-check",
  );
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(entry({ checkIds: [WEBARCH_CHECK] }), catalog),
    ),
    "check-card-mismatch",
  );
});

test("a factual correction must list every check on its affected cards", () => {
  assert.equal(
    errorCodeOf(() => parseCorrectionEntry(factual({ checkIds: [] }), catalog)),
    "check-not-listed",
  );
  // Wording corrections do not have to enumerate checks.
  assert.equal(
    parseCorrectionEntry(entry({ checkIds: [] }), catalog).checkIds.length,
    0,
  );
});

test("duplicate references within one entry are rejected", () => {
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(entry({ cardIds: [WRIGHT, WRIGHT] }), catalog),
    ),
    "duplicate-reference",
  );
});

test("malformed input of any shape fails with malformed-entry, never a raw TypeError", () => {
  for (const input of [null, undefined, [], "entry", 7]) {
    assert.equal(
      errorCodeOf(() => parseCorrectionEntry(input, catalog)),
      "malformed-entry",
    );
  }
});

test("bad dates, identifiers, enums and empty card lists each have a named code", () => {
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(entry({ date: "2026-02-30" }), catalog),
    ),
    "invalid-date",
  );
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(entry({ date: "2026-1-1" }), catalog),
    ),
    "invalid-date",
  );
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(entry({ id: "Has Spaces" }), catalog),
    ),
    "invalid-id",
  );
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(entry({ changeType: "typo" }), catalog),
    ),
    "unknown-change-type",
  );
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(
        entry({ reviewerRole: "independent-human-reviewer" }),
        catalog,
      ),
    ),
    "unknown-reviewer-role",
  );
  assert.equal(
    errorCodeOf(() => parseCorrectionEntry(entry({ cardIds: [] }), catalog)),
    "empty-card-list",
  );
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(entry({ notes: "typo field" }), catalog),
    ),
    "unexpected-field",
  );
});

test("the invalidation flag must agree with the change type", () => {
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(factual({ invalidatesReview: false }), catalog),
    ),
    "invalidation-mismatch",
  );
  assert.equal(
    errorCodeOf(() =>
      parseCorrectionEntry(entry({ invalidatesReview: true }), catalog),
    ),
    "invalidation-mismatch",
  );
});

test("a register rejects duplicate entry IDs and keeps an empty register valid", () => {
  assert.equal(
    errorCodeOf(() => buildCorrectionRegister([entry(), entry()], catalog)),
    "duplicate-entry-id",
  );
  assert.deepEqual(buildCorrectionRegister([], catalog), []);
});

test("review flags never mutate reflections or the register inputs", () => {
  const before = structuredClone(reflections);
  const register = buildCorrectionRegister([factual()], catalog);
  const registerBefore = structuredClone(register);
  reviewFlagsFor(register, reflections);
  assert.deepEqual(reflections, before);
  assert.deepEqual(register, registerBefore);
});

test("the report is explicitly unpopulated until a register has entries", () => {
  const register = buildCorrectionRegister([], catalog);
  assert.deepEqual(correctionReport(register, catalog, {}), {
    status: "unpopulated",
    entries: [],
  });
});

test("the catalog correction seed records the Release C wording fix without invalidating private reviews", () => {
  const register = buildCorrectionRegister(seedCorrections, catalog);
  assert.deepEqual(
    register.map((entry) => entry.id),
    ["corr-release-c-james-method-option", "corr-release-d-bush-link-locator"],
  );
  assert.equal(correctionReport(register, catalog, {}).status, "recorded");
  assert.deepEqual(
    reviewFlagsFor(register, [
      {
        ideaId: "discovery-c-james-method-before-verdict",
        reflection: "My private interpretation",
      },
    ]),
    [],
  );
});

test("the report lists entries newest first and filters by card, change type and date range", () => {
  const register = buildCorrectionRegister(
    [
      entry({ id: "corr-older", date: "2026-11-01" }),
      entry({
        id: "corr-newer-b",
        date: "2026-11-20",
        cardIds: [WEBARCH],
        checkIds: [WEBARCH_CHECK],
      }),
      entry({ id: "corr-newer-a", date: "2026-11-20" }),
    ],
    catalog,
  );
  const all = correctionReport(register, catalog, {});
  assert.equal(all.status, "recorded");
  assert.deepEqual(
    all.entries.map((row) => row.id),
    ["corr-newer-a", "corr-newer-b", "corr-older"],
  );
  assert.deepEqual(
    correctionReport(register, catalog, { cardId: WEBARCH }).entries.map(
      (row) => row.id,
    ),
    ["corr-newer-b"],
  );
  assert.deepEqual(
    correctionReport(register, catalog, {
      from: "2026-11-10",
      to: "2026-11-30",
    }).entries.map((row) => row.id),
    ["corr-newer-a", "corr-newer-b"],
  );
  assert.deepEqual(
    correctionReport(register, catalog, { changeType: "factual" }).entries,
    [],
  );
});

test("report queries with unknown or malformed filters fail with named errors", () => {
  const register = buildCorrectionRegister([], catalog);
  assert.equal(
    errorCodeOf(() =>
      correctionReport(register, catalog, { cardId: "no-such-card" }),
    ),
    "unknown-card",
  );
  assert.equal(
    errorCodeOf(() =>
      correctionReport(register, catalog, { changeType: "rewrite" }),
    ),
    "unknown-change-type",
  );
  assert.equal(
    errorCodeOf(() =>
      correctionReport(register, catalog, { from: "2026-13-01" }),
    ),
    "invalid-date",
  );
  assert.equal(
    errorCodeOf(() =>
      correctionReport(register, catalog, {
        from: "2026-11-30",
        to: "2026-11-01",
      }),
    ),
    "invalid-query",
  );
});
