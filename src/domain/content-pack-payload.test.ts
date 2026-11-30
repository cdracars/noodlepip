import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import { checks } from "./checks.ts";
import {
  ContentPackCompatibilityError,
  ContentPackPayloadError,
  parseCompatibleContentPack,
  parseContentPackPayload,
} from "./content-pack-payload.ts";
import { ContentPackValidationError } from "./content-pack-types.ts";
import { stories } from "./stories.ts";

/** A fresh, independently written payload exercising every record kind. */
function sample() {
  return {
    formatVersion: 1,
    cards: [
      {
        id: "card-a",
        title: "A small card",
        topic: "Science",
        body: "First line.\nSecond line.",
        prompt: "What changed?",
      },
    ],
    stories: [
      {
        id: "story-a",
        title: "A small story",
        subtitle: "One idea",
        author: "Example Author",
        kind: "article",
        sourceUrl: "https://example.org/article",
        topic: "Science",
        accent: "#245C4F",
        ideaIds: ["card-a"],
        summary: "A short summary.",
      },
    ],
    checks: [
      {
        id: "check-a",
        ideaId: "card-a",
        takeaway: "One thing changed.",
        prompt: "Which changed?",
        options: [
          { id: "a", label: "The first" },
          { id: "b", label: "The second" },
        ],
        correctOptionId: "a",
        distractorRationales: { b: "The second stayed put." },
        explanation: "Only the first moved.",
        sourceLabel: "Example, section 1",
        sourceUrl: "https://example.org/article#one",
      },
    ],
    media: [
      {
        id: "media-a",
        relativePath: "images/card-a.png",
        kind: "image",
        sizeBytes: 1024,
        sha256: "a".repeat(64),
        license: "CC0-1.0",
        provenanceIds: ["provenance-a"],
      },
    ],
  };
}

/** The public rejection: which field failed and why. */
function rejection(input: unknown): ContentPackPayloadError {
  try {
    parseContentPackPayload(input);
  } catch (error) {
    assert.ok(error instanceof ContentPackPayloadError, String(error));
    return error;
  }
  return assert.fail("expected the payload to be rejected");
}
function failure(input: unknown): readonly [string, string] {
  const { field, code } = rejection(input);
  return [field, code];
}
/** The sample with one nested value replaced, or removed when omitted. */
function edited(path: readonly (string | number)[], ...value: unknown[]) {
  const input = sample();
  let target: object = input;
  for (const key of path.slice(0, -1)) target = Reflect.get(target, key);
  const last = path[path.length - 1];
  if (value.length) Reflect.set(target, last, value[0]);
  else Reflect.deleteProperty(target, last);
  return input;
}

test("a valid payload parses into equal values detached from the unchanged input", () => {
  const input = sample();
  const parsed = parseContentPackPayload(input);
  assert.deepEqual(parsed, sample());
  assert.deepEqual(input, sample());

  input.cards[0].title = "Changed afterwards";
  input.stories[0].ideaIds.push("card-b");
  input.checks[0].options[0].label = "Changed afterwards";
  input.checks[0].distractorRationales.b = "Changed afterwards";
  input.media[0].provenanceIds.push("provenance-b");
  assert.deepEqual(parsed, sample());
});

test("rejections are a named error with a field path that never echoes input text", () => {
  const secret = "SECRET-INPUT-TEXT";
  assert.deepEqual(failure(null), ["$", "invalid"]);
  assert.deepEqual(failure(secret), ["$", "invalid"]);
  assert.deepEqual(failure(edited(["formatVersion"])), [
    "formatVersion",
    "required",
  ]);
  for (const version of [0, 2, "1", secret]) {
    assert.deepEqual(failure(edited(["formatVersion"], version)), [
      "formatVersion",
      "invalid",
    ]);
  }
  assert.deepEqual(failure(edited(["cards", 0, "title"])), [
    "cards[0].title",
    "required",
  ]);
  assert.deepEqual(failure(edited(["cards", 0, "topic"], secret)), [
    "cards[0].topic",
    "invalid",
  ]);
  assert.deepEqual(failure(edited(["checks", 0, "options", 1, "label"], 7)), [
    "checks[0].options[1].label",
    "invalid",
  ]);
  assert.deepEqual(failure(edited(["media", 0, "provenanceIds", 0], null)), [
    "media[0].provenanceIds[0]",
    "invalid",
  ]);
  const error = rejection(edited(["stories", 0, "kind"], secret));
  assert.equal(error.name, "ContentPackPayloadError");
  assert.equal(error.field, "stories[0].kind");
  assert.doesNotMatch(`${error.message} ${JSON.stringify(error)}`, /SECRET/);
});

/** Every record position in the format, with its reported path. */
const recordPositions: readonly [string, readonly (string | number)[]][] = [
  ["cards[0]", ["cards", 0]],
  ["stories[0]", ["stories", 0]],
  ["checks[0]", ["checks", 0]],
  ["checks[0].options[0]", ["checks", 0, "options", 0]],
  ["media[0]", ["media", 0]],
];
function recordAt(input: object, path: readonly (string | number)[]): object {
  return path.reduce<object>((value, key) => Reflect.get(value, key), input);
}

test("unknown string and symbol fields are rejected at every record without echoing their names", () => {
  for (const [field, path] of [
    ["$", []] as const,
    ...recordPositions,
  ] satisfies readonly [string, readonly (string | number)[]][]) {
    for (const key of ["SECRET-KEY", "__proto__", Symbol("SECRET-KEY")]) {
      const input = sample();
      Object.defineProperty(recordAt(input, path), key, {
        enumerable: true,
        value: "extra",
      });
      const error = rejection(input);
      assert.deepEqual([error.field, error.code], [field, "unknown"]);
      assert.doesNotMatch(error.message, /SECRET|__proto__/);
    }
  }
});

test("accessors are rejected at their field without being invoked", () => {
  let reads = 0;
  const trap = {
    enumerable: true,
    get(): never {
      reads++;
      throw new Error("must not invoke");
    },
  };
  for (const [field, path] of [
    ["formatVersion", ["formatVersion"]],
    ["cards", ["cards"]],
    ["cards[0].body", ["cards", 0, "body"]],
    ["stories[0].sourceUrl", ["stories", 0, "sourceUrl"]],
    ["checks[0].distractorRationales", ["checks", 0, "distractorRationales"]],
    [
      "checks[0].distractorRationales",
      ["checks", 0, "distractorRationales", "b"],
    ],
    ["media[0].sha256", ["media", 0, "sha256"]],
  ] as const) {
    const input = sample();
    Object.defineProperty(
      recordAt(input, path.slice(0, -1)),
      path[path.length - 1],
      trap,
    );
    assert.deepEqual(failure(input), [field, "invalid"], field);
  }
  assert.equal(reads, 0);
});

test("non-plain and unreadable records are rejected, while null-prototype records are accepted", () => {
  class CardLike {}
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  const unreadable = new Proxy(
    {},
    {
      ownKeys() {
        throw new Error("SECRET unreadable");
      },
    },
  );
  for (const bad of [
    new Date(),
    new CardLike(),
    Object.create(sample().cards[0]),
    [],
    unreadable,
    revoked.proxy,
  ]) {
    assert.deepEqual(failure(edited(["cards", 0], bad)), [
      "cards[0]",
      "invalid",
    ]);
  }
  assert.deepEqual(failure(unreadable), ["$", "invalid"]);
  assert.deepEqual(
    failure(edited(["checks", 0, "distractorRationales"], unreadable)),
    ["checks[0].distractorRationales", "invalid"],
  );
  const bare = Object.assign(Object.create(null), sample().cards[0]);
  assert.deepEqual(
    parseContentPackPayload(edited(["cards", 0], bare)),
    sample(),
  );
});

/** Link-consistent payload with the stated number of records in each section. */
function sized(counts: {
  cards: number;
  perStory: number;
  stories?: number;
  checks?: number;
  options?: number;
  media?: number;
  provenanceIds?: number;
}) {
  const base = sample();
  const cards = Array.from({ length: counts.cards }, (_, index) => ({
    ...base.cards[0],
    id: `card-${index}`,
  }));
  const storyCount =
    counts.stories ?? Math.ceil(counts.cards / counts.perStory);
  return {
    formatVersion: 1,
    cards,
    stories: Array.from({ length: storyCount }, (_, index) => ({
      ...base.stories[0],
      id: `story-${index}`,
      ideaIds: Array.from(
        { length: counts.perStory },
        (_, offset) =>
          `card-${(index * counts.perStory + offset) % counts.cards}`,
      ),
    })),
    checks: Array.from({ length: counts.checks ?? 0 }, (_, index) => ({
      ...base.checks[0],
      id: `check-${index}`,
      ideaId: "card-0",
      options: Array.from({ length: counts.options ?? 2 }, (_, option) => ({
        id: "abcdefghij"[option],
        label: `Choice ${option}`,
      })),
      distractorRationales: {},
    })),
    media: Array.from({ length: counts.media ?? 0 }, (_, index) => ({
      ...base.media[0],
      id: `media-${index}`,
      relativePath: `images/${index}.png`,
      provenanceIds: Array.from(
        { length: counts.provenanceIds ?? 1 },
        (_, id) => `provenance-${id}`,
      ),
    })),
  };
}

test("every list accepts its documented maximum count", () => {
  for (const input of [
    sized({ cards: 1000, perStory: 100, checks: 2000, options: 6 }),
    sized({ cards: 1, perStory: 1, stories: 500 }),
    sized({ cards: 1, perStory: 1, media: 500 }),
    sized({ cards: 1, perStory: 1, media: 1, provenanceIds: 16 }),
  ]) {
    assert.deepEqual(parseContentPackPayload(input), input);
  }
});

/** Every list position with its reported path and maximum. */
const listPositions: readonly [string, readonly (string | number)[], number][] =
  [
    ["cards", ["cards"], 1000],
    ["stories", ["stories"], 500],
    ["stories[0].ideaIds", ["stories", 0, "ideaIds"], 100],
    ["checks", ["checks"], 2000],
    ["checks[0].options", ["checks", 0, "options"], 6],
    ["media", ["media"], 500],
    ["media[0].provenanceIds", ["media", 0, "provenanceIds"], 16],
  ];

test("oversized lists are refused by their count before any element is read", () => {
  for (const [field, path, maximum] of listPositions) {
    // Holes would be reported at an element path if elements were read first.
    for (const length of [maximum + 1, 2 ** 32 - 1]) {
      assert.deepEqual(failure(edited(path, new Array(length))), [
        field,
        "limit",
      ]);
    }
  }
});

test("lists that need content refuse to be empty or short", () => {
  for (const [field, path, short] of [
    ["cards", ["cards"], []],
    ["stories[0].ideaIds", ["stories", 0, "ideaIds"], []],
    [
      "checks[0].options",
      ["checks", 0, "options"],
      [{ id: "a", label: "Only choice" }],
    ],
    ["media[0].provenanceIds", ["media", 0, "provenanceIds"], []],
  ] as const) {
    assert.deepEqual(failure(edited(path, short)), [field, "invalid"], field);
  }
});

test("sparse, accessor-backed, decorated and unreadable lists are rejected safely", () => {
  let reads = 0;
  for (const [field, path] of listPositions) {
    const list = () => {
      const value: unknown = recordAt(sample(), path);
      assert.ok(Array.isArray(value));
      return value;
    };
    const sparse = list();
    delete sparse[0];
    assert.deepEqual(failure(edited(path, sparse)), [`${field}[0]`, "invalid"]);

    const trapped = Object.defineProperty(list(), 0, {
      get(): never {
        reads++;
        throw new Error("must not invoke");
      },
    });
    assert.deepEqual(failure(edited(path, trapped)), [
      `${field}[0]`,
      "invalid",
    ]);

    const decorated = Object.assign(list(), { "SECRET-KEY": true });
    assert.deepEqual(failure(edited(path, decorated)), [field, "unknown"]);

    class Subclass extends Array {}
    const revoked = Proxy.revocable([], {});
    revoked.revoke();
    for (const bad of [Subclass.from(list()), revoked.proxy, { length: 1 }]) {
      assert.deepEqual(failure(edited(path, bad)), [field, "invalid"]);
    }
  }
  assert.equal(reads, 0);
});

test("a list reporting an impossible length cannot slip under its minimum", () => {
  for (const length of [Number.NaN, -1, 0.5, "1"]) {
    const lying = new Proxy<string[]>([], {
      getOwnPropertyDescriptor(target, key) {
        const descriptor = Reflect.getOwnPropertyDescriptor(target, key);
        return key === "length" && descriptor
          ? { ...descriptor, value: length }
          : descriptor;
      },
    });
    assert.deepEqual(
      failure(edited(["media", 0, "provenanceIds"], lying)),
      ["media[0].provenanceIds", "invalid"],
      String(length),
    );
  }
});

/** Text fields with their documented maximum length and line policy. */
const textFields: readonly [
  string,
  readonly (string | number)[],
  number,
  "single-line" | "multiline",
][] = [
  ["cards[0].title", ["cards", 0, "title"], 120, "single-line"],
  ["cards[0].body", ["cards", 0, "body"], 6000, "multiline"],
  ["cards[0].prompt", ["cards", 0, "prompt"], 500, "multiline"],
  ["stories[0].title", ["stories", 0, "title"], 120, "single-line"],
  ["stories[0].subtitle", ["stories", 0, "subtitle"], 200, "single-line"],
  ["stories[0].author", ["stories", 0, "author"], 200, "single-line"],
  ["stories[0].summary", ["stories", 0, "summary"], 1000, "multiline"],
  ["checks[0].takeaway", ["checks", 0, "takeaway"], 500, "multiline"],
  ["checks[0].prompt", ["checks", 0, "prompt"], 500, "multiline"],
  [
    "checks[0].options[0].label",
    ["checks", 0, "options", 0, "label"],
    500,
    "single-line",
  ],
  [
    "checks[0].distractorRationales",
    ["checks", 0, "distractorRationales", "b"],
    1000,
    "multiline",
  ],
  ["checks[0].explanation", ["checks", 0, "explanation"], 2000, "multiline"],
  ["checks[0].sourceLabel", ["checks", 0, "sourceLabel"], 500, "single-line"],
];

test("text fields accept their documented maximum and refuse longer, blank or unreadable text", () => {
  for (const [field, path, maximum, lines] of textFields) {
    for (const good of [
      "t".repeat(maximum),
      "Café \u{1F331}",
      ...(lines === "multiline" ? ["one\r\n\ttwo"] : []),
    ]) {
      const input = edited(path, good);
      assert.deepEqual(parseContentPackPayload(input), input, field);
    }
    for (const bad of [
      "t".repeat(maximum + 1),
      "",
      " \n ",
      "nul\u0000",
      "delete\u007f",
      "high\ud800",
      "low\udc00",
      ...(lines === "single-line" ? ["one\ntwo", "one\ttwo", "one\r"] : []),
    ]) {
      assert.deepEqual(
        failure(edited(path, bad)),
        [field, "invalid"],
        `${field}: ${JSON.stringify(bad.slice(0, 12))}`,
      );
    }
  }
});

test("record identifiers use the bounded non-reserved pack slug", () => {
  for (const [field, path] of [
    ["cards[0].id", ["cards", 0, "id"]],
    ["stories[0].id", ["stories", 0, "id"]],
    ["stories[0].ideaIds[0]", ["stories", 0, "ideaIds", 0]],
    ["checks[0].id", ["checks", 0, "id"]],
    ["checks[0].ideaId", ["checks", 0, "ideaId"]],
    ["checks[0].options[0].id", ["checks", 0, "options", 0, "id"]],
    ["checks[0].correctOptionId", ["checks", 0, "correctOptionId"]],
    ["media[0].id", ["media", 0, "id"]],
    ["media[0].provenanceIds[0]", ["media", 0, "provenanceIds", 0]],
  ] as const) {
    for (const bad of [
      "",
      "a".repeat(81),
      "Upper",
      "two--hyphens",
      "-leading",
      "under_score",
      "dir/name",
      "..",
      "line\n",
      "constructor",
      "prototype",
    ]) {
      assert.deepEqual(failure(edited(path, bad)), [field, "invalid"], bad);
    }
  }
  const longest = "a".repeat(80);
  const input = edited(["media", 0, "id"], longest);
  assert.deepEqual(parseContentPackPayload(input), input);
});

test("story accents are six-digit hex colors", () => {
  for (const bad of ["", "red", "#fff", "#12345G", "#1234567", " #245C4F"]) {
    assert.deepEqual(failure(edited(["stories", 0, "accent"], bad)), [
      "stories[0].accent",
      "invalid",
    ]);
  }
  const input = edited(["stories", 0, "accent"], "#abcdef");
  assert.deepEqual(parseContentPackPayload(input), input);
});

test("source URLs must be bounded, credential-free public HTTPS citations", () => {
  const unsafe = [
    "   ",
    "http://example.org/article",
    "javascript:alert(1)",
    "file:///etc/passwd",
    "data:text/plain,hello",
    "//example.org/article",
    "/article",
    "https:example.org",
    "https:\\\\example.org",
    "https://example.org\\article",
    "https://user@example.org/",
    "https://user:secret@example.org/",
    "https://example.org:8443/",
    "https://localhost/",
    "https://127.0.0.1/",
    "https://[::1]/",
    "https://intranet/",
    "https://printer.local/",
    "https://example.org/?access_token=abc",
    " https://example.org/",
    "https://example.org/a b",
    "https://example.org/\ud800",
    `https://example.org/${"a".repeat(2029)}`,
  ];
  for (const [field, path] of [
    ["stories[0].sourceUrl", ["stories", 0, "sourceUrl"]],
    ["checks[0].sourceUrl", ["checks", 0, "sourceUrl"]],
  ] as const) {
    for (const url of unsafe) {
      assert.deepEqual(failure(edited(path, url)), [field, "invalid"], url);
    }
    for (const url of [
      "https://example.org/path?page=2#section",
      `https://example.org/${"a".repeat(2028)}`,
    ]) {
      const input = edited(path, url);
      assert.deepEqual(parseContentPackPayload(input), input);
    }
  }
});

test("only an original story may leave its source URL empty", () => {
  const original = edited(["stories", 0, "kind"], "original");
  original.stories[0].sourceUrl = "";
  assert.deepEqual(parseContentPackPayload(original), original);

  original.stories[0].sourceUrl = "http://example.org/";
  assert.deepEqual(failure(original), ["stories[0].sourceUrl", "invalid"]);

  for (const kind of ["book", "article"]) {
    const input = edited(["stories", 0, "kind"], kind);
    input.stories[0].sourceUrl = "";
    assert.deepEqual(failure(input), ["stories[0].sourceUrl", "invalid"]);
  }
  assert.deepEqual(failure(edited(["checks", 0, "sourceUrl"], "")), [
    "checks[0].sourceUrl",
    "invalid",
  ]);
});

test("media paths are local relative paths made of safe portable segments", () => {
  const field = "media[0].relativePath";
  const path = ["media", 0, "relativePath"];
  for (const good of [
    "cover.png",
    "Audio/Intro_v2.final.mp3",
    "a/b/c/d/e/f/g/h.vtt",
    "console/nullable.txt",
    "s".repeat(80),
    `${"a".repeat(79)}/${"b".repeat(79)}/${"c".repeat(80)}`,
  ]) {
    const input = edited(path, good);
    assert.deepEqual(parseContentPackPayload(input), input, good);
  }
  for (const bad of [
    "",
    "/etc/passwd",
    "//server/share",
    "C:/Windows/file",
    "C:\\Windows\\file",
    "c:file",
    "..",
    "../outside.png",
    "images/../../outside.png",
    "images/./card.png",
    ".",
    "images//card.png",
    "images/",
    "images\\card.png",
    "%2e%2e/outside.png",
    "https://example.org/card.png",
    "file:card.png",
    "data:text/plain,hello",
    "card.png?token=1",
    "card.png#one",
    "card.png:stream",
    "~/card.png",
    ".hidden",
    "images/.hidden",
    "card.png.",
    "images./card.png",
    "two words.png",
    "card.png\n",
    "card\u0000.png",
    "caf\u00e9.png",
    "nul",
    "images/CON.txt",
    "com1.png",
    "Lpt9/card.png",
    "s".repeat(81),
    `${"a".repeat(80)}/${"b".repeat(79)}/${"c".repeat(80)}`,
    "a/b/c/d/e/f/g/h/i.vtt",
  ]) {
    assert.deepEqual(failure(edited(path, bad)), [field, "invalid"], bad);
  }
});

test("media declares a bounded checksum, size, kind and allowed license", () => {
  const upper = edited(["media", 0, "sha256"], "ABCDEF01".repeat(8));
  assert.equal(
    parseContentPackPayload(upper).media[0].sha256,
    "abcdef01".repeat(8),
  );
  assert.equal(upper.media[0].sha256, "ABCDEF01".repeat(8));

  for (const [key, bad] of [
    ["sha256", ""],
    ["sha256", "a".repeat(63)],
    ["sha256", "a".repeat(65)],
    ["sha256", "g".repeat(64)],
    ["sha256", `${"a".repeat(64)}\n`],
    ["sizeBytes", 0],
    ["sizeBytes", -1],
    ["sizeBytes", 1.5],
    ["sizeBytes", Number.NaN],
    ["sizeBytes", Number.POSITIVE_INFINITY],
    ["sizeBytes", "1024"],
    ["kind", "script"],
    ["license", "CC-BY-4.0"],
  ] as const) {
    assert.deepEqual(failure(edited(["media", 0, key], bad)), [
      `media[0].${key}`,
      "invalid",
    ]);
  }
});

test("declared media bytes are capped per asset and across the payload", () => {
  const largest = edited(["media", 0, "sizeBytes"], 67_108_864);
  assert.deepEqual(parseContentPackPayload(largest), largest);
  assert.deepEqual(failure(edited(["media", 0, "sizeBytes"], 67_108_865)), [
    "media[0].sizeBytes",
    "limit",
  ]);

  const pair = sized({ cards: 1, perStory: 1, media: 2 });
  pair.media[0].sizeBytes = 33_554_432;
  pair.media[1].sizeBytes = 33_554_432;
  assert.deepEqual(parseContentPackPayload(pair), pair);
  pair.media[1].sizeBytes += 1;
  assert.deepEqual(failure(pair), ["media[1].sizeBytes", "limit"]);
});

/** Two of everything, consistently linked, so one edit creates one defect. */
function linked() {
  return sized({
    cards: 2,
    perStory: 1,
    checks: 2,
    options: 3,
    media: 2,
    provenanceIds: 2,
  });
}

test("duplicate, dangling and orphaned links are rejected at the offending field", () => {
  assert.deepEqual(parseContentPackPayload(linked()), linked());
  const cases: readonly [
    string,
    string,
    (input: ReturnType<typeof linked>) => void,
  ][] = [
    [
      "cards[1].id",
      "duplicate",
      (input) => {
        input.cards[1].id = "card-0";
      },
    ],
    [
      "stories[1].id",
      "duplicate",
      (input) => {
        input.stories[1].id = "story-0";
      },
    ],
    [
      "checks[1].id",
      "duplicate",
      (input) => {
        input.checks[1].id = "check-0";
      },
    ],
    [
      "checks[1].ideaId",
      "dangling",
      (input) => {
        input.checks[1].ideaId = "secret-missing";
      },
    ],
    [
      "stories[1].ideaIds[1]",
      "dangling",
      (input) => {
        input.stories[1].ideaIds.push("secret-missing");
      },
    ],
    [
      "stories[1].ideaIds[1]",
      "duplicate",
      (input) => {
        input.stories[1].ideaIds.push("card-1");
      },
    ],
    [
      "cards[1]",
      "orphan",
      (input) => {
        input.stories.pop();
      },
    ],
  ];
  for (const [field, code, damage] of cases) {
    const input = linked();
    damage(input);
    const error = rejection(input);
    assert.deepEqual([error.field, error.code], [field, code]);
    assert.doesNotMatch(error.message, /secret|card-|story-|check-/);
  }
});

test("each check has distinct options, one of them correct", () => {
  const repeated = linked();
  repeated.checks[1].options[2].id = "a";
  assert.deepEqual(failure(repeated), ["checks[1].options[2].id", "duplicate"]);

  assert.deepEqual(
    failure(edited(["checks", 0, "correctOptionId"], "secret-option")),
    ["checks[0].correctOptionId", "dangling"],
  );
});

test("rationale keys are optional and name only incorrect options", () => {
  const field = "checks[0].distractorRationales";
  const rationales = ["checks", 0, "distractorRationales"];
  for (const input of [edited(rationales), edited(rationales, {})]) {
    assert.deepEqual(parseContentPackPayload(input), input);
  }
  for (const key of ["secret-key", "__proto__", "constructor", "c"]) {
    const map = Object.defineProperty({}, key, {
      enumerable: true,
      value: "Feedback.",
    });
    const error = rejection(edited(rationales, map));
    assert.deepEqual([error.field, error.code], [field, "dangling"], key);
    assert.doesNotMatch(error.message, /secret|proto|constructor/);
  }
  assert.deepEqual(failure(edited(rationales, { a: "Correct choice." })), [
    field,
    "invalid",
  ]);
  assert.deepEqual(
    failure(edited(rationales, { [Symbol("b")]: "Feedback." })),
    [field, "unknown"],
  );
  assert.deepEqual(failure(edited(rationales, undefined)), [field, "invalid"]);
});

test("media identities, paths and evidence references do not repeat", () => {
  const ids = linked();
  ids.media[1].id = "media-0";
  assert.deepEqual(failure(ids), ["media[1].id", "duplicate"]);

  // Case-insensitive filesystems would store both under one name.
  const paths = linked();
  paths.media[1].relativePath = "Images/0.PNG";
  assert.deepEqual(failure(paths), ["media[1].relativePath", "duplicate"]);

  const evidence = linked();
  evidence.media[1].provenanceIds[1] = "provenance-0";
  assert.deepEqual(failure(evidence), [
    "media[1].provenanceIds[1]",
    "duplicate",
  ]);
});

test("a sourced story can carry a complete evidenced publication date without changing its text", () => {
  const input = sample();
  Object.assign(input.stories[0], {
    publicationYear: 1858,
    publicationYearBasis: "Represented English translation edition",
    publicationYearEvidenceUrl: "https://example.org/title-page",
  });
  const parsed = parseContentPackPayload(input);
  assert.deepEqual(parsed.stories[0], input.stories[0]);
  assert.notEqual(parsed.stories[0], input.stories[0]);
});

test("publication metadata is all-or-nothing and cannot assign a source year to an original deck", () => {
  const metadata = {
    publicationYear: 1858,
    publicationYearBasis: "Represented translation edition",
    publicationYearEvidenceUrl: "https://example.org/title-page",
  };
  for (const missing of Object.keys(metadata)) {
    const input = sample();
    Object.assign(input.stories[0], metadata);
    Reflect.deleteProperty(input.stories[0], missing);
    assert.throws(
      () => parseContentPackPayload(input),
      ContentPackPayloadError,
    );
  }
  const input = sample();
  Object.assign(input.stories[0], metadata, { kind: "original" });
  assert.throws(() => parseContentPackPayload(input), ContentPackPayloadError);
});

test("publication fields reject invalid years, labels, URLs and getters", () => {
  const metadata = {
    publicationYear: 1858,
    publicationYearBasis: "Translation edition",
    publicationYearEvidenceUrl: "https://example.org/title-page",
  };
  const invalid: readonly [string, unknown][] = [
    ["publicationYear", 0],
    ["publicationYear", 10000],
    ["publicationYear", 1858.5],
    ["publicationYear", "1858"],
    ["publicationYearBasis", " "],
    ["publicationYearBasis", "x".repeat(201)],
    ["publicationYearEvidenceUrl", "https://user:secret@example.org/"],
  ];
  for (const [field, value] of invalid) {
    const input = sample();
    Object.assign(input.stories[0], metadata, { [field]: value });
    assert.equal(rejection(input).field, `stories[0].${field}`);
  }
  let reads = 0;
  const input = sample();
  Object.assign(input.stories[0], metadata);
  Object.defineProperty(input.stories[0], "publicationYear", {
    get() {
      reads++;
      return 1858;
    },
    enumerable: true,
  });
  assert.throws(() => parseContentPackPayload(input), ContentPackPayloadError);
  assert.equal(reads, 0);
});

test("the bundled 166-card, 32-story, 130-check catalog parses unchanged and detached", () => {
  const input = {
    formatVersion: 1,
    cards: ideas,
    stories,
    checks,
    media: [],
  };
  const before = JSON.stringify(input);
  const parsed = parseContentPackPayload(input);
  assert.equal(parsed.cards.length, 166);
  assert.equal(parsed.stories.length, 32);
  assert.equal(parsed.checks.length, 130);
  assert.deepEqual(parsed, input);
  assert.equal(JSON.stringify(input), before);
  assert.notEqual(parsed.cards[0], ideas[0]);
  assert.notEqual(parsed.stories[0].ideaIds, stories[0].ideaIds);
  assert.notEqual(parsed.checks[0].options, checks[0].options);
});

function manifest(overrides: Readonly<Record<string, unknown>> = {}) {
  return {
    packId: "sample-pack",
    version: "1.0.0",
    title: "Sample pack",
    description: "A sample.",
    sizeBytes: 100,
    sha256: "c".repeat(64),
    license: "MIT",
    cardCount: 1,
    minAppVersion: "1.2.3",
    ...overrides,
  };
}
function incompatibility(
  manifestInput: unknown,
  payloadInput: unknown,
  runningAppVersion: unknown,
): ContentPackCompatibilityError {
  try {
    parseCompatibleContentPack(manifestInput, payloadInput, runningAppVersion);
  } catch (error) {
    assert.ok(error instanceof ContentPackCompatibilityError, String(error));
    return error;
  }
  return assert.fail("expected the pack to be incompatible");
}

test("an agreeing manifest, payload and app version return both parsed values", () => {
  const manifestInput = manifest({ sha256: "C".repeat(64) });
  const payloadInput = sample();
  const result = parseCompatibleContentPack(
    manifestInput,
    payloadInput,
    "1.2.3",
  );
  assert.deepEqual(result, { manifest: manifest(), payload: sample() });
  assert.notEqual(result.manifest, manifestInput);
  assert.notEqual(result.payload.cards, payloadInput.cards);
  assert.deepEqual(manifestInput, manifest({ sha256: "C".repeat(64) }));
  assert.deepEqual(payloadInput, sample());
});

test("the manifest card count must equal the parsed payload card count", () => {
  for (const cardCount of [2, 1000]) {
    const error = incompatibility(manifest({ cardCount }), sample(), "1.2.3");
    assert.equal(error.name, "ContentPackCompatibilityError");
    assert.equal(error.reason, "card-count-mismatch");
    assert.equal(error.field, "manifest.cardCount");
  }
});

test("invalid manifests and payloads keep their own named errors without echoing input", () => {
  assert.throws(
    () =>
      parseCompatibleContentPack(
        manifest({ "SECRET-KEY": true, cardCount: 0 }),
        sample(),
        "1.2.3",
      ),
    (error: unknown) => {
      assert.ok(error instanceof ContentPackValidationError);
      assert.deepEqual(
        error.issues.map((issue) => [issue.field, issue.code]),
        [
          ["$", "unknown"],
          ["cardCount", "invalid"],
        ],
      );
      assert.doesNotMatch(
        `${error.message} ${JSON.stringify(error.issues)}`,
        /SECRET/,
      );
      return true;
    },
  );
  assert.throws(
    () =>
      parseCompatibleContentPack(
        manifest(),
        edited(["cards", 0, "title"], ""),
        "1.2.3",
      ),
    { name: "ContentPackPayloadError", field: "cards[0].title" },
  );
});

function runs(minAppVersion: string, runningAppVersion: string): boolean {
  try {
    parseCompatibleContentPack(
      manifest({ minAppVersion }),
      sample(),
      runningAppVersion,
    );
    return true;
  } catch (error) {
    assert.ok(error instanceof ContentPackCompatibilityError, String(error));
    assert.equal(error.reason, "app-too-old");
    assert.equal(error.field, "manifest.minAppVersion");
    return false;
  }
}

/** Ascending precedence, led by the worked example in SemVer 2.0.0 section 11. */
const ascending = [
  "1.0.0-alpha",
  "1.0.0-alpha.1",
  "1.0.0-alpha.beta",
  "1.0.0-beta",
  "1.0.0-beta.2",
  "1.0.0-beta.11",
  "1.0.0-rc.1",
  "1.0.0",
  "1.9.0",
  "1.10.0",
  "2.0.0-1",
  "2.0.0-2",
  "2.0.0-10",
  "2.0.0-9007199254740992",
  "2.0.0-9007199254740993",
  "2.0.0--1",
  "2.0.0-Beta",
  "2.0.0-alpha",
  "2.0.0",
  "2.0.9",
  "2.0.10",
  "10.0.0",
];

test("the running app must have SemVer 2 precedence at or above the minimum", () => {
  ascending.forEach((minimum, minimumRank) => {
    ascending.forEach((running, runningRank) => {
      assert.equal(
        runs(minimum, running),
        runningRank >= minimumRank,
        `app ${running} for minimum ${minimum}`,
      );
    });
  });
});

test("build metadata never changes compatibility", () => {
  assert.equal(runs("1.2.3+zzz", "1.2.3"), true);
  assert.equal(runs("1.2.3", "1.2.3+001"), true);
  assert.equal(runs("1.2.3+2", "1.2.3+1"), true);
  assert.equal(runs("1.2.3-rc.1+9", "1.2.3-rc.1+1"), true);
  assert.equal(runs("1.2.3", "1.2.3-rc.1+999"), false);
  assert.equal(runs("1.2.4", "1.2.3+999"), false);
});

test("an invalid running app version is a named error that does not echo it", () => {
  for (const version of [
    "",
    "1.2",
    "v1.2.3",
    "01.2.3",
    "1.2.3-01",
    "1.2.3\n",
    " 1.2.3",
    "9007199254740992.0.0",
    `1.2.3+${"a".repeat(123)}`,
    "SECRET-VERSION",
    123,
    null,
    undefined,
    { toString: () => "9.9.9" },
  ]) {
    const error = incompatibility(manifest(), sample(), version);
    assert.equal(error.reason, "app-version-invalid", String(version));
    assert.equal(error.field, "runningAppVersion");
    assert.doesNotMatch(error.message, /SECRET/);
  }
});

test("an older app is told to update before a newer payload format is judged", () => {
  const future = { formatVersion: 2, somethingNew: true };
  const error = incompatibility(
    manifest({ minAppVersion: "2.0.0" }),
    future,
    "1.2.3",
  );
  assert.equal(error.reason, "app-too-old");
});

test("a media file cannot also be a directory regardless of path case or declaration order", () => {
  for (const paths of [
    ["images/cover.png", "IMAGES/COVER.PNG/thumb.png"],
    ["IMAGES/COVER.PNG/thumb.png", "images/cover.png"],
  ]) {
    const input = sample();
    const asset = input.media[0];
    input.media = [
      { ...asset, relativePath: paths[0] },
      { ...asset, id: "media-b", relativePath: paths[1] },
    ];
    assert.deepEqual(failure(input), ["media[1].relativePath", "invalid"]);
  }
});

test("shared media directories use one spelling across case-sensitive and case-insensitive hosts", () => {
  for (const paths of [
    ["images/a.png", "Images/b.png"],
    ["Images/b.png", "images/a.png"],
  ]) {
    const input = sample();
    const asset = input.media[0];
    input.media = [
      { ...asset, relativePath: paths[0] },
      { ...asset, id: "media-b", relativePath: paths[1] },
    ];
    assert.deepEqual(failure(input), ["media[1].relativePath", "invalid"]);
  }
});

test("pack citation URLs reject ambiguous authorities, credential fragments and Unicode line separators", () => {
  for (const url of [
    "https://:@example.org/",
    "https://a.localhost../",
    "https://example.org:443/",
    "https://example.org/#access_token=private",
    "https://example.org/a" + String.fromCodePoint(0x85) + "b",
    "https://example.org/a" + String.fromCodePoint(0x2028) + "b",
  ]) {
    assert.deepEqual(failure(edited(["stories", 0, "sourceUrl"], url)), [
      "stories[0].sourceUrl",
      "invalid",
    ]);
  }
  const valid = edited(
    ["stories", 0, "sourceUrl"],
    "https://example.org/article#part-one",
  );
  assert.deepEqual(parseContentPackPayload(valid), valid);
});
