import { ideaTopics, type Idea } from "./catalog.ts";
import type { ComprehensionCheck } from "./checks.ts";
import {
  contentPackLimits,
  ContentPackValidationError,
  isContentPackSlug,
  isReadableText,
  isSha256,
  parseContentPackManifest,
  parseSemver,
  plainRecordDescriptors,
  type ContentPackManifest,
  type ContentPackMediaAsset,
  type ContentPackPayload,
  type SemanticVersion,
} from "./content-pack-types.ts";
import { shareableSourceUrl } from "./idea-sharing.ts";
import {
  validateContentPack,
  type ContentIssue,
} from "./content-pack-validation.ts";
import type { Story } from "./stories.ts";

/** Engineering format guards; not storage, layout or performance guarantees.
 * Identifier, card text and card count limits match the existing manifest and
 * personal-idea limits.
 */
export const contentPackPayloadLimits = {
  cardTitleCharacters: contentPackLimits.titleCharacters,
  cardBodyCharacters: 6000,
  promptCharacters: 500,
  storyTitleCharacters: contentPackLimits.titleCharacters,
  storyBylineCharacters: 200,
  storySummaryCharacters: contentPackLimits.descriptionCharacters,
  checkTextCharacters: 500,
  checkExplanationCharacters: 2000,
  rationaleCharacters: 1000,
  sourceUrlCharacters: 2048,
  cardCount: contentPackLimits.cardCount,
  storyCount: 500,
  storyCardCount: 100,
  checkCount: 2000,
  optionCount: 6,
  mediaCount: 500,
  provenanceIdCount: 16,
  mediaPathCharacters: 240,
  mediaPathSegmentCharacters: 80,
  mediaPathDepth: 8,
  mediaAssetBytes: contentPackLimits.sizeBytes,
  /** Declared sizes only; no media bytes are read. */
  mediaTotalBytes: contentPackLimits.sizeBytes,
} as const;
export type ContentPackPayloadCode =
  | "required"
  | "invalid"
  | "unknown"
  | "limit"
  | "duplicate"
  | "dangling"
  | "orphan";
/** The first rejected field. Paths contain format field names and indexes only. */
export class ContentPackPayloadError extends Error {
  readonly field: string;
  readonly code: ContentPackPayloadCode;
  constructor(field: string, code: ContentPackPayloadCode) {
    super(`Invalid content pack payload at ${field} (${code}).`);
    this.name = "ContentPackPayloadError";
    this.field = field;
    this.code = code;
  }
}

type Reader<T> = (value: unknown, path: string) => T;
function fail(path: string, code: ContentPackPayloadCode = "invalid"): never {
  throw new ContentPackPayloadError(path, code);
}
function descriptorsOf(value: unknown, path: string) {
  if (typeof value !== "object" || value === null) return fail(path);
  try {
    return plainRecordDescriptors(value) ?? fail(path);
  } catch {
    return fail(path);
  }
}
/** An accessor is rejected without being invoked. */
function dataValue(descriptor: PropertyDescriptor, path: string): unknown {
  return "value" in descriptor ? descriptor.value : fail(path);
}
function record(value: unknown, path: string, keys: readonly string[]) {
  const descriptors = descriptorsOf(value, path);
  if (
    Reflect.ownKeys(descriptors).some(
      (key) => !keys.some((allowed) => allowed === key),
    )
  )
    return fail(path, "unknown");
  const child = (key: string) => (path === "$" ? key : `${path}.${key}`);
  return {
    has: (key: string) => Object.hasOwn(descriptors, key),
    read<T>(key: string, reader: Reader<T>): T {
      if (!Object.hasOwn(descriptors, key)) return fail(child(key), "required");
      return reader(dataValue(descriptors[key], child(key)), child(key));
    },
  };
}
/** The length is checked before any key or element is enumerated. */
function elementsOf(
  value: unknown,
  path: string,
  minimum: number,
  maximum: number,
): readonly unknown[] {
  try {
    if (!Array.isArray(value)) return fail(path);
    if (Object.getPrototypeOf(value) !== Array.prototype) return fail(path);
    const length: unknown = Object.getOwnPropertyDescriptor(
      value,
      "length",
    )?.value;
    // A hostile proxy can misreport its length.
    if (
      typeof length !== "number" ||
      !Number.isSafeInteger(length) ||
      length < 0
    )
      return fail(path);
    if (length > maximum) return fail(path, "limit");
    if (length < minimum) return fail(path);
    const extra = Reflect.ownKeys(value).some(
      (key) =>
        key !== "length" &&
        !(
          typeof key === "string" &&
          /^(?:0|[1-9]\d*)$/.test(key) &&
          Number(key) < length
        ),
    );
    if (extra) return fail(path, "unknown");
    const elements: unknown[] = [];
    for (let index = 0; index < length; index++) {
      const element = `${path}[${index}]`;
      const descriptor = Object.getOwnPropertyDescriptor(value, index);
      if (!descriptor) return fail(element);
      elements.push(dataValue(descriptor, element));
    }
    return elements;
  } catch (error) {
    if (error instanceof ContentPackPayloadError) throw error;
    return fail(path);
  }
}
function list<T>(
  item: Reader<T>,
  minimum: number,
  maximum: number,
): Reader<T[]> {
  return (value, path) =>
    elementsOf(value, path, minimum, maximum).map((entry, index) =>
      item(entry, `${path}[${index}]`),
    );
}
const text: Reader<string> = (value, path) =>
  typeof value === "string" ? value : fail(path);
function matching(accepts: (value: string) => boolean): Reader<string> {
  return (value, path) => {
    const candidate = text(value, path);
    return accepts(candidate) ? candidate : fail(path);
  };
}
const slug = matching(isContentPackSlug);
const line = (maximum: number) =>
  matching((value) => isReadableText(value, maximum, "single-line"));
const prose = (maximum: number) =>
  matching((value) => isReadableText(value, maximum, "multiline"));
const accent = matching(
  (value) => value.length === 7 && /^#[0-9a-f]{6}$/i.test(value),
);
const limits = contentPackPayloadLimits;
/** Pack citations additionally reject ambiguous authority spelling and known
 * credential fragments. This checks syntax, not DNS reachability or source rights.
 */
function publicSourceUrl(value: string): boolean {
  if (
    !isReadableText(value, limits.sourceUrlCharacters, "single-line") ||
    /[\s\u0085]/u.test(value) ||
    !value.startsWith("https://") ||
    value.includes("\\") ||
    shareableSourceUrl(value) === null
  )
    return false;
  const authority = value.slice(8).split(/[/?#]/, 1)[0];
  if (/[@:]/.test(authority)) return false;
  const url = new URL(value);
  const hostname = url.hostname.replace(/\.$/, "");
  if (
    hostname.length > 253 ||
    !hostname
      .split(".")
      .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
  )
    return false;
  try {
    const fragment = decodeURIComponent(url.hash.slice(1));
    return !/(?:^|[?&;/])(?:token|access_token|api_key|apikey|secret|password|authorization)=/i.test(
      fragment,
    );
  } catch {
    return false;
  }
}
const sourceUrl = matching(publicSourceUrl);
const originalSourceUrl: Reader<string> = (value, path) =>
  value === "" ? "" : sourceUrl(value, path);
/** Rejects the first repeated value at the path of its repeat. */
function checkDistinct(
  values: readonly string[],
  pathAt: (index: number) => string,
): void {
  const seen = new Set<string>();
  values.forEach((value, index) => {
    if (seen.has(value)) fail(pathAt(index), "duplicate");
    seen.add(value);
  });
}
function choice<T>(allowed: readonly T[]): Reader<T> {
  return (value, path) => {
    const found = allowed.find((entry) => entry === value);
    return found === undefined ? fail(path) : found;
  };
}

/** Portable ASCII segments: no root, scheme, traversal, hidden or device name. */
const mediaPath = matching(
  (value) =>
    value.length <= limits.mediaPathCharacters &&
    value.split("/").length <= limits.mediaPathDepth &&
    value
      .split("/")
      .every(
        (segment) =>
          segment.length <= limits.mediaPathSegmentCharacters &&
          /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9_-])?$/i.test(segment) &&
          !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(segment),
      ),
);
const sha256: Reader<string> = (value, path) =>
  matching(isSha256)(value, path).toLowerCase();
const mediaBytes: Reader<number> = (value, path) => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1)
    return fail(path);
  return value > limits.mediaAssetBytes ? fail(path, "limit") : value;
};

const card: Reader<Idea> = (value, path) => {
  const fields = record(value, path, [
    "id",
    "title",
    "topic",
    "body",
    "prompt",
  ]);
  return {
    id: fields.read("id", slug),
    title: fields.read("title", line(limits.cardTitleCharacters)),
    topic: fields.read("topic", choice(ideaTopics)),
    body: fields.read("body", prose(limits.cardBodyCharacters)),
    prompt: fields.read("prompt", prose(limits.promptCharacters)),
  };
};
const story: Reader<Story> = (value, path) => {
  const fields = record(value, path, [
    "id",
    "title",
    "subtitle",
    "author",
    "kind",
    "sourceUrl",
    "topic",
    "accent",
    "ideaIds",
    "summary",
    "publicationYear",
    "publicationYearBasis",
    "publicationYearEvidenceUrl",
  ]);
  const kind = fields.read(
    "kind",
    choice(["book", "article", "original"] as const),
  );
  const publicationKeys = [
    "publicationYear",
    "publicationYearBasis",
    "publicationYearEvidenceUrl",
  ];
  if (publicationKeys.some((key) => fields.has(key))) {
    if (kind === "original") return fail(`${path}.publicationYear`);
    const missing = publicationKeys.find((key) => !fields.has(key));
    if (missing) return fail(`${path}.${missing}`, "required");
  }
  return {
    id: fields.read("id", slug),
    title: fields.read("title", line(limits.storyTitleCharacters)),
    subtitle: fields.read("subtitle", line(limits.storyBylineCharacters)),
    author: fields.read("author", line(limits.storyBylineCharacters)),
    kind,
    sourceUrl: fields.read(
      "sourceUrl",
      kind === "original" ? originalSourceUrl : sourceUrl,
    ),
    topic: fields.read("topic", choice(ideaTopics)),
    accent: fields.read("accent", accent),
    ideaIds: fields.read("ideaIds", list(slug, 1, limits.storyCardCount)),
    summary: fields.read("summary", prose(limits.storySummaryCharacters)),
    ...(fields.has("publicationYear")
      ? {
          publicationYear: fields.read("publicationYear", (year, yearPath) =>
            typeof year === "number" &&
            Number.isSafeInteger(year) &&
            year >= 1 &&
            year <= 9999
              ? year
              : fail(yearPath),
          ),
          publicationYearBasis: fields.read(
            "publicationYearBasis",
            line(limits.storyBylineCharacters),
          ),
          publicationYearEvidenceUrl: fields.read(
            "publicationYearEvidenceUrl",
            (url, urlPath): `https://${string}` => {
              const valid = sourceUrl(url, urlPath);
              return `https://${valid.slice(8)}`;
            },
          ),
        }
      : {}),
  };
};
const option: Reader<ComprehensionCheck["options"][number]> = (value, path) => {
  const fields = record(value, path, ["id", "label"]);
  return {
    id: fields.read("id", slug),
    label: fields.read("label", line(limits.checkTextCharacters)),
  };
};
/** Keys are validated before their values; a path never contains a key. */
function rationales(
  optionIds: ReadonlySet<string>,
  correctOptionId: string,
): Reader<Record<string, string>> {
  return (value, path) => {
    const descriptors = descriptorsOf(value, path);
    return Object.fromEntries(
      Reflect.ownKeys(descriptors).map((key): [string, string] => {
        if (typeof key !== "string") return fail(path, "unknown");
        if (!optionIds.has(key)) return fail(path, "dangling");
        if (key === correctOptionId) return fail(path);
        const feedback = dataValue(descriptors[key], path);
        return [key, prose(limits.rationaleCharacters)(feedback, path)];
      }),
    );
  };
}
const check: Reader<ComprehensionCheck> = (value, path) => {
  const fields = record(value, path, [
    "id",
    "ideaId",
    "takeaway",
    "prompt",
    "options",
    "correctOptionId",
    "distractorRationales",
    "explanation",
    "sourceLabel",
    "sourceUrl",
  ]);
  const options = fields.read("options", list(option, 2, limits.optionCount));
  checkDistinct(
    options.map((entry) => entry.id),
    (index) => `${path}.options[${index}].id`,
  );
  const optionIds = new Set(options.map((entry) => entry.id));
  const correctOptionId = fields.read("correctOptionId", slug);
  if (!optionIds.has(correctOptionId))
    fail(`${path}.correctOptionId`, "dangling");
  return {
    id: fields.read("id", slug),
    ideaId: fields.read("ideaId", slug),
    takeaway: fields.read("takeaway", prose(limits.checkTextCharacters)),
    prompt: fields.read("prompt", prose(limits.promptCharacters)),
    options,
    correctOptionId,
    ...(fields.has("distractorRationales")
      ? {
          distractorRationales: fields.read(
            "distractorRationales",
            rationales(optionIds, correctOptionId),
          ),
        }
      : {}),
    explanation: fields.read(
      "explanation",
      prose(limits.checkExplanationCharacters),
    ),
    sourceLabel: fields.read("sourceLabel", line(limits.checkTextCharacters)),
    sourceUrl: fields.read("sourceUrl", sourceUrl),
  };
};
const provenanceIds: Reader<string[]> = (value, path) => {
  const ids = list(slug, 1, limits.provenanceIdCount)(value, path);
  checkDistinct(ids, (index) => `${path}[${index}]`);
  return ids;
};
const mediaAsset: Reader<ContentPackMediaAsset> = (value, path) => {
  const fields = record(value, path, [
    "id",
    "relativePath",
    "kind",
    "sizeBytes",
    "sha256",
    "license",
    "provenanceIds",
  ]);
  return {
    id: fields.read("id", slug),
    relativePath: fields.read("relativePath", mediaPath),
    kind: fields.read(
      "kind",
      choice(["image", "audio", "video", "captions", "transcript"] as const),
    ),
    sizeBytes: fields.read("sizeBytes", mediaBytes),
    sha256: fields.read("sha256", sha256),
    license: fields.read("license", choice(["MIT", "CC0-1.0"] as const)),
    provenanceIds: fields.read("provenanceIds", provenanceIds),
  };
};

/** Locates the first catalog link issue without repeating any record identifier. */
function linkFailure(payload: ContentPackPayload, issue: ContentIssue): never {
  const second = (ids: readonly string[], id: string) =>
    ids.indexOf(id, ids.indexOf(id) + 1);
  const at = (records: readonly { readonly id: string }[]) =>
    records.findIndex((entry) => entry.id === issue.recordId);
  const again = (records: readonly { readonly id: string }[]) =>
    second(
      records.map((entry) => entry.id),
      issue.recordId,
    );
  const related = issue.relatedId ?? "";
  switch (issue.code) {
    case "duplicate-card-id":
      return fail(`cards[${again(payload.cards)}].id`, "duplicate");
    case "duplicate-story-id":
      return fail(`stories[${again(payload.stories)}].id`, "duplicate");
    case "duplicate-check-id":
      return fail(`checks[${again(payload.checks)}].id`, "duplicate");
    case "dangling-check-idea":
      return fail(`checks[${at(payload.checks)}].ideaId`, "dangling");
    case "unknown-story-card": {
      const index = at(payload.stories);
      const card = payload.stories[index].ideaIds.indexOf(related);
      return fail(`stories[${index}].ideaIds[${card}]`, "dangling");
    }
    case "duplicate-story-card": {
      const index = at(payload.stories);
      const card = second(payload.stories[index].ideaIds, related);
      return fail(`stories[${index}].ideaIds[${card}]`, "duplicate");
    }
    case "orphan-card":
      return fail(`cards[${at(payload.cards)}]`, "orphan");
  }
}
function checkMedia(media: readonly ContentPackMediaAsset[]): void {
  checkDistinct(
    media.map((asset) => asset.id),
    (index) => `media[${index}].id`,
  );
  checkDistinct(
    media.map((asset) => asset.relativePath.toLowerCase()),
    (index) => `media[${index}].relativePath`,
  );
  const files = new Set<string>();
  const directories = new Map<string, string>();
  let total = 0;
  media.forEach((asset, index) => {
    const path = asset.relativePath.toLowerCase();
    const parts = asset.relativePath.split("/");
    const parents = parts
      .slice(0, -1)
      .map((_, parent) => parts.slice(0, parent + 1).join("/"));
    if (
      directories.has(path) ||
      parents.some((parent) => files.has(parent.toLowerCase()))
    )
      fail(`media[${index}].relativePath`);
    for (const parent of parents) {
      const key = parent.toLowerCase();
      const spelling = directories.get(key);
      if (spelling !== undefined && spelling !== parent)
        fail(`media[${index}].relativePath`);
      directories.set(key, parent);
    }
    files.add(path);
    total += asset.sizeBytes;
    if (total > limits.mediaTotalBytes)
      fail(`media[${index}].sizeBytes`, "limit");
  });
}

/** Return a new validated payload or throw ContentPackPayloadError. The input is never mutated. */
export function parseContentPackPayload(input: unknown): ContentPackPayload {
  const fields = record(input, "$", [
    "formatVersion",
    "cards",
    "stories",
    "checks",
    "media",
  ]);
  const payload: ContentPackPayload = {
    formatVersion: fields.read("formatVersion", choice([1] as const)),
    cards: fields.read("cards", list(card, 1, limits.cardCount)),
    stories: fields.read("stories", list(story, 0, limits.storyCount)),
    checks: fields.read("checks", list(check, 0, limits.checkCount)),
    media: fields.read("media", list(mediaAsset, 0, limits.mediaCount)),
  };
  const [issue] = validateContentPack(payload);
  if (issue) linkFailure(payload, issue);
  checkMedia(payload.media);
  return payload;
}

export type ContentPackCompatibilityReason =
  "app-version-invalid" | "app-too-old" | "card-count-mismatch";
export class ContentPackCompatibilityError extends Error {
  readonly reason: ContentPackCompatibilityReason;
  readonly field:
    "runningAppVersion" | "manifest.minAppVersion" | "manifest.cardCount";
  constructor(
    reason: ContentPackCompatibilityReason,
    field: ContentPackCompatibilityError["field"],
  ) {
    super(`Incompatible content pack at ${field} (${reason}).`);
    this.name = "ContentPackCompatibilityError";
    this.reason = reason;
    this.field = field;
  }
}
/** An unknown manifest field name is input text, so it is reported at the root. */
function parseManifest(input: unknown): ContentPackManifest {
  try {
    return parseContentPackManifest(input);
  } catch (error) {
    if (!(error instanceof ContentPackValidationError)) throw error;
    throw new ContentPackValidationError(
      error.issues.map((issue) =>
        issue.code === "unknown" ? { ...issue, field: "$" } : issue,
      ),
    );
  }
}
/** SemVer 2 ordering of one prerelease identifier. Numeric ones have no leading
 * zeroes, so length then text orders them without losing integer precision.
 */
function compareIdentifiers(left: string, right: string): number {
  const leftNumeric = /^\d+$/.test(left);
  if (leftNumeric !== /^\d+$/.test(right)) return leftNumeric ? -1 : 1;
  if (leftNumeric && left.length !== right.length)
    return left.length - right.length;
  return left < right ? -1 : left > right ? 1 : 0;
}
export function comparePrecedence(
  left: SemanticVersion,
  right: SemanticVersion,
): number {
  for (let index = 0; index < left.core.length; index++) {
    const difference = left.core[index] - right.core[index];
    if (difference) return difference;
  }
  // A release outranks any of its prereleases.
  if (!left.prerelease.length || !right.prerelease.length)
    return right.prerelease.length - left.prerelease.length;
  const shared = Math.min(left.prerelease.length, right.prerelease.length);
  for (let index = 0; index < shared; index++) {
    const difference = compareIdentifiers(
      left.prerelease[index],
      right.prerelease[index],
    );
    if (difference) return difference;
  }
  return left.prerelease.length - right.prerelease.length;
}
function checkAppVersion(minimum: string, running: unknown): void {
  const current = typeof running === "string" ? parseSemver(running) : null;
  if (!current)
    throw new ContentPackCompatibilityError(
      "app-version-invalid",
      "runningAppVersion",
    );
  const required = parseSemver(minimum);
  if (!required || comparePrecedence(current, required) < 0)
    throw new ContentPackCompatibilityError(
      "app-too-old",
      "manifest.minAppVersion",
    );
}
/** Validates the manifest, the running app version, then the payload, and returns
 * detached values. This checks neither payload bytes (see pack-integrity.ts),
 * provenance, licensing nor publisher authenticity, and installs nothing.
 */
export function parseCompatibleContentPack(
  manifestInput: unknown,
  payloadInput: unknown,
  runningAppVersion: unknown,
): {
  readonly manifest: ContentPackManifest;
  readonly payload: ContentPackPayload;
} {
  const manifest = parseManifest(manifestInput);
  checkAppVersion(manifest.minAppVersion, runningAppVersion);
  const payload = parseContentPackPayload(payloadInput);
  if (manifest.cardCount !== payload.cards.length)
    throw new ContentPackCompatibilityError(
      "card-count-mismatch",
      "manifest.cardCount",
    );
  return { manifest, payload };
}
