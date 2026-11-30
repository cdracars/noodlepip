import {
  parseContentPackManifest,
  isContentPackSlug,
  isReadableText,
  type ContentPackManifest,
  type ContentPackPayload,
} from "./content-pack-types.ts";
import {
  parseCompatibleContentPack,
  contentPackPayloadLimits,
} from "./content-pack-payload.ts";
import {
  encodeEditorialIdentity,
  decodeEditorialIdentity,
  type EditorialSha256,
} from "./editorial-revisions.ts";
import { shareableSourceUrl } from "./personal-source.ts";

export type PackItemKind = "card" | "check" | "story";
/** Engineering limits for the first local text-only installer, not format-wide or available-space guarantees. */
export const packFileLimits = {
  containerUnits: 20 * 1024 * 1024,
  containerBytes: 20 * 1024 * 1024,
  payloadBytes: 8 * 1024 * 1024,
  tombstones: 2000,
} as const;
export interface PackItemRevision {
  readonly kind: PackItemKind;
  readonly itemId: string;
  readonly revision: number;
}
export interface PackTombstone {
  readonly kind: PackItemKind;
  readonly itemId: string;
  readonly title: string;
  readonly reason: string;
  readonly retirementRevision: number;
  readonly replacement: string | null;
}
export interface PackFile {
  readonly manifest: ContentPackManifest;
  readonly payload: ContentPackPayload;
  readonly payloadText: string;
  readonly language: string;
  readonly attribution: { readonly label: string; readonly url: string };
  readonly revisions: readonly PackItemRevision[];
  readonly tombstones: readonly PackTombstone[];
  /** Integrity identity of all release metadata and exact payload text, not publisher authentication. */
  readonly releaseDigest: string;
}
/**
 * Convert an inspected parse result back to its local container representation.
 * This is serialization, not input validation or an integrity/authenticity check.
 * A receiver must call parsePackFile again before trusting or activating it;
 * TypeScript's PackFile annotation does not make a caller-created object trusted.
 */
export function serializePackFile(file: PackFile): string {
  return JSON.stringify({
    format: "noodlepip.content-pack",
    formatVersion: 1,
    manifest: file.manifest,
    payloadText: file.payloadText,
    language: file.language,
    attribution: file.attribution,
    revisions: file.revisions,
    tombstones: file.tombstones,
  });
}
export class PackFileError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(`This local content pack could not be opened (${code}).`);
    this.name = "PackFileError";
    this.code = code;
  }
}
function fail(code: string): never {
  throw new PackFileError(code);
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail("record");
  return value as Record<string, unknown>;
}
function text(value: unknown): string {
  if (typeof value !== "string") fail("text");
  return value;
}
function fields(
  value: unknown,
  names: readonly string[],
): Record<string, unknown> {
  const row = record(value);
  if (
    Object.keys(row).length !== names.length ||
    names.some((name) => !Object.hasOwn(row, name))
  )
    fail("fields");
  return row;
}
function positive(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0)
    fail("revision");
  return value;
}
function kind(value: unknown): PackItemKind {
  if (value !== "card" && value !== "check" && value !== "story") fail("kind");
  return value;
}
function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) fail("list");
  return value;
}
function itemId(value: unknown, owner: string, itemKind: PackItemKind): string {
  const id = text(value);
  if (!isContentPackSlug(id)) fail("item-identity");
  encodeEditorialIdentity({ packId: owner, kind: itemKind, itemId: id });
  return id;
}
function replacementId(value: unknown, itemKind: PackItemKind): string | null {
  if (value === null) return null;
  const id = text(value);
  const identity = decodeEditorialIdentity(id, itemKind);
  if (
    !id.startsWith("pack:") ||
    identity.kind !== itemKind ||
    encodeEditorialIdentity(identity) !== id
  )
    fail("replacement");
  return id;
}
/** Conservative subset of BCP 47; this tag is metadata, never a translation-quality claim. */
function languageTag(value: unknown): string {
  const tag = text(value);
  if (tag.length > 63 || !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(tag))
    fail("language");
  if (
    typeof Intl !== "undefined" &&
    typeof Intl.getCanonicalLocales === "function"
  ) {
    try {
      return Intl.getCanonicalLocales(tag)[0] ?? fail("language");
    } catch {
      return fail("language");
    }
  }
  return tag
    .split("-")
    .map((part, index) =>
      index === 0
        ? part.toLowerCase()
        : /^[A-Za-z]{2}$/.test(part)
          ? part.toUpperCase()
          : /^[A-Za-z]{4}$/.test(part)
            ? part[0].toUpperCase() + part.slice(1).toLowerCase()
            : part.toLowerCase(),
    )
    .join("-");
}
function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const row = record(value);
  return `{${Object.keys(row)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(row[key])}`)
    .join(",")}}`;
}
async function hash(
  bytes: Uint8Array,
  sha256: EditorialSha256,
): Promise<string> {
  try {
    const result = await sha256(bytes);
    if (typeof result !== "string" || !/^[a-f0-9]{64}$/.test(result))
      fail("digest-unavailable");
    return result;
  } catch {
    return fail("digest-unavailable");
  }
}
/** Opens a local container only; this neither activates content nor establishes source rights. */
export async function parsePackFile(
  raw: string,
  runningVersion: string,
  sha256: EditorialSha256,
): Promise<PackFile> {
  try {
    return await open(raw, runningVersion, sha256);
  } catch (error) {
    if (error instanceof PackFileError) throw error;
    return fail("invalid-content");
  }
}
async function open(
  raw: string,
  runningVersion: string,
  sha256: EditorialSha256,
): Promise<PackFile> {
  if (
    typeof raw !== "string" ||
    raw.length > packFileLimits.containerUnits ||
    new TextEncoder().encode(raw).length > packFileLimits.containerBytes
  )
    fail("input-over-cap");
  const row = fields(JSON.parse(raw), [
    "format",
    "formatVersion",
    "manifest",
    "payloadText",
    "language",
    "attribution",
    "revisions",
    "tombstones",
  ]);
  if (row.format !== "noodlepip.content-pack" || row.formatVersion !== 1)
    fail("format");
  const manifest = parseContentPackManifest(row.manifest);
  if (
    manifest.packId === "noodlepip-starter" ||
    manifest.packId === "personal" ||
    manifest.packId.startsWith("personal-")
  )
    fail("pack-identity");
  const payloadText = text(row.payloadText);
  const attribution = fields(row.attribution, ["label", "url"]);
  const label = text(attribution.label);
  const url = text(attribution.url);
  if (
    !isReadableText(label, 200, "single-line") ||
    !isReadableText(url, 2048, "single-line") ||
    !shareableSourceUrl(url)
  )
    fail("attribution");
  const language = languageTag(row.language);
  if (manifest.language !== undefined && manifest.language !== language)
    fail("language-mismatch");
  const revisionInputs = list(row.revisions);
  if (
    revisionInputs.length >
    contentPackPayloadLimits.cardCount +
      contentPackPayloadLimits.checkCount +
      contentPackPayloadLimits.storyCount
  )
    fail("revision-limit");
  const revisions = revisionInputs.map((input): PackItemRevision => {
    const item = fields(input, ["kind", "itemId", "revision"]);
    const itemKind = kind(item.kind);
    return {
      kind: itemKind,
      itemId: itemId(item.itemId, manifest.packId, itemKind),
      revision: positive(item.revision),
    };
  });
  const tombstoneInputs = list(row.tombstones);
  if (tombstoneInputs.length > packFileLimits.tombstones)
    fail("tombstone-limit");
  const tombstones = tombstoneInputs.map((input): PackTombstone => {
    const item = fields(input, [
      "kind",
      "itemId",
      "title",
      "reason",
      "retirementRevision",
      "replacement",
    ]);
    const itemKind = kind(item.kind);
    const title = text(item.title);
    const reason = text(item.reason);
    if (
      !isReadableText(title, 120, "single-line") ||
      !isReadableText(reason, 1000, "multiline")
    )
      fail("tombstone-text");
    return {
      kind: itemKind,
      itemId: itemId(item.itemId, manifest.packId, itemKind),
      title,
      reason,
      retirementRevision: positive(item.retirementRevision),
      replacement: replacementId(item.replacement, itemKind),
    };
  });
  const bytes = new TextEncoder().encode(payloadText);
  if (bytes.length > packFileLimits.payloadBytes) fail("input-over-cap");
  if (bytes.length !== manifest.sizeBytes) fail("size-mismatch");
  if ((await hash(bytes, sha256)) !== manifest.sha256) fail("hash-mismatch");
  const { payload } = parseCompatibleContentPack(
    manifest,
    JSON.parse(payloadText),
    runningVersion,
  );
  if (payload.media.length) fail("media-unsupported");
  const current = new Set([
    ...payload.cards.map((item) => `card:${item.id}`),
    ...payload.checks.map((item) => `check:${item.id}`),
    ...payload.stories.map((item) => `story:${item.id}`),
  ]);
  const declared = new Set(
    revisions.map((item) => `${item.kind}:${item.itemId}`),
  );
  if (
    declared.size !== revisions.length ||
    declared.size !== current.size ||
    [...declared].some((id) => !current.has(id))
  )
    fail("revision-coverage");
  const retired = new Set(
    tombstones.map((item) => `${item.kind}:${item.itemId}`),
  );
  if (
    retired.size !== tombstones.length ||
    [...retired].some((id) => current.has(id))
  )
    fail("tombstone-conflict");
  const result = {
    manifest,
    payload,
    payloadText,
    language,
    attribution: { label, url },
    revisions,
    tombstones,
  };
  const releaseDigest = await hash(
    new TextEncoder().encode(
      canonical({
        format: "noodlepip.content-pack",
        formatVersion: 1,
        manifest,
        payloadText,
        language,
        attribution: result.attribution,
        revisions,
        tombstones,
      }),
    ),
    sha256,
  );
  return freeze({ ...result, releaseDigest });
}
