import { isReadableText, parseSemver } from "./content-pack-types.ts";
import {
  decodeEditorialIdentity,
  encodeEditorialIdentity,
} from "./editorial-revisions.ts";
import { ideaIds } from "./catalog.ts";
import type { Library } from "./library.ts";

/** Portable labels are unverified display metadata, never proof of installation or retirement. */
export interface ExternalCardReference {
  readonly id: string;
  readonly title: string;
  readonly packTitle: string;
}
export interface PackVersionReference {
  readonly packId: string;
  readonly version: string;
  readonly digest: string;
}
export interface RetiredCardReference {
  readonly ideaId: string;
  readonly title: string;
  readonly reason: string;
  readonly retirementRevision: number;
  readonly replacement: string | null;
}
export class PackReferenceError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(`Invalid portable pack reference: ${code}. Your data was kept.`);
    this.name = "PackReferenceError";
    this.code = code;
  }
}
function fail(code: string): never {
  throw new PackReferenceError(code);
}
function guarded<T>(operation: () => T): T {
  try {
    return operation();
  } catch (error) {
    if (error instanceof PackReferenceError) throw error;
    return fail("invalid-input");
  }
}
function fields(
  input: unknown,
  expected: readonly string[],
): Record<string, unknown> {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    fail("record");
  const keys = Reflect.ownKeys(input);
  if (
    keys.length !== expected.length ||
    keys.some((key) => typeof key !== "string" || !expected.includes(key))
  )
    fail("fields");
  const output: Record<string, unknown> = Object.create(null);
  for (const key of expected) {
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !("value" in descriptor) || !descriptor.enumerable)
      fail("field");
    output[key] = descriptor.value;
  }
  return output;
}
/** At most 100 own data elements; array extras, holes and accessor elements reject. */
function list(input: unknown): unknown[] {
  if (!Array.isArray(input) || Object.getPrototypeOf(input) !== Array.prototype)
    fail("list");
  const length = Object.getOwnPropertyDescriptor(input, "length");
  if (
    !length ||
    !("value" in length) ||
    !Number.isSafeInteger(length.value) ||
    length.value < 0
  )
    fail("list");
  if (length.value > 100) fail("limit");
  if (Reflect.ownKeys(input).length !== length.value + 1) fail("list");
  const values: unknown[] = [];
  for (let i = 0; i < length.value; i++) {
    const descriptor = Object.getOwnPropertyDescriptor(input, String(i));
    if (!descriptor || !("value" in descriptor) || !descriptor.enumerable)
      fail("list");
    values.push(descriptor.value);
  }
  return values;
}
function unique<T>(rows: T[], key: (row: T) => string): T[] {
  if (new Set(rows.map(key)).size !== rows.length) fail("duplicate");
  return rows;
}
function externalId(input: unknown): string {
  const identity = decodeEditorialIdentity(input, "card");
  if (
    identity.packId === "noodlepip-starter" ||
    identity.kind !== "card" ||
    encodeEditorialIdentity(identity) !== input
  )
    fail("identity");
  return encodeEditorialIdentity(identity);
}
function cardId(input: unknown): string {
  if (typeof input !== "string") fail("identity");
  if (ideaIds.has(input)) return input;
  return externalId(input);
}
function text(input: unknown, max: number, multiline = false): string {
  if (
    typeof input !== "string" ||
    !isReadableText(input, max, multiline ? "multiline" : "single-line")
  )
    fail("text");
  return input;
}
export function parseExternalCardReferences(
  input: unknown,
): ExternalCardReference[] {
  return guarded(() => {
    return unique(
      list(input).map((item: unknown) => {
        const row = fields(item, ["id", "title", "packTitle"]);
        return {
          id: externalId(row.id),
          title: text(row.title, 120),
          packTitle: text(row.packTitle, 120),
        };
      }),
      (row) => row.id,
    );
  });
}
/** Current unverified labels win; labels cannot establish editorial identity or availability. */
export function mergeExternalCardReferences(
  current: unknown,
  incoming: unknown,
): ExternalCardReference[] {
  const first = parseExternalCardReferences(current);
  const ids = new Set(first.map((item) => item.id));
  return parseExternalCardReferences([
    ...first,
    ...parseExternalCardReferences(incoming).filter(
      (item) => !ids.has(item.id),
    ),
  ]);
}
export function parsePackVersionReferences(
  input: unknown,
): PackVersionReference[] {
  return guarded(() =>
    unique(
      list(input).map((item) => {
        const row = fields(item, ["packId", "version", "digest"]);
        if (
          typeof row.packId !== "string" ||
          typeof row.version !== "string" ||
          typeof row.digest !== "string"
        )
          fail("version");
        encodeEditorialIdentity({
          packId: row.packId,
          kind: "card",
          itemId: "entry",
        });
        if (!parseSemver(row.version)) fail("version");
        if (!/^[a-f0-9]{64}$/.test(row.digest)) fail("digest");
        return { packId: row.packId, version: row.version, digest: row.digest };
      }),
      (row) => `${row.packId}:${row.version}`,
    ),
  );
}
export function mergePackVersionReferences(
  current: unknown,
  incoming: unknown,
): PackVersionReference[] {
  const first = parsePackVersionReferences(current);
  const rows = new Map(
    first.map((row) => [`${row.packId}:${row.version}`, row]),
  );
  for (const row of parsePackVersionReferences(incoming)) {
    const key = `${row.packId}:${row.version}`;
    const previous = rows.get(key);
    if (previous && previous.digest !== row.digest) fail("version-conflict");
    if (!previous) rows.set(key, row);
  }
  return parsePackVersionReferences([...rows.values()]);
}
/** Imported retirement text is unverified metadata until resolved against a verified pack. */
export function parseRetiredCardReferences(
  input: unknown,
): RetiredCardReference[] {
  return guarded(() =>
    unique(
      list(input).map((item) => {
        const row = fields(item, [
          "ideaId",
          "title",
          "reason",
          "retirementRevision",
          "replacement",
        ]);
        if (
          typeof row.retirementRevision !== "number" ||
          !Number.isSafeInteger(row.retirementRevision) ||
          row.retirementRevision <= 0
        )
          fail("revision");
        return {
          ideaId: cardId(row.ideaId),
          title: text(row.title, 120),
          reason: text(row.reason, 1000, true),
          retirementRevision: row.retirementRevision,
          replacement:
            row.replacement === null ? null : cardId(row.replacement),
        };
      }),
      (row) => row.ideaId,
    ),
  );
}
/** This merges backup metadata only. It cannot make a retirement authoritative. */
export function mergeRetiredCardReferences(
  current: unknown,
  incoming: unknown,
): RetiredCardReference[] {
  const rows = new Map(
    parseRetiredCardReferences(current).map((row) => [row.ideaId, row]),
  );
  for (const row of parseRetiredCardReferences(incoming)) {
    const previous = rows.get(row.ideaId);
    if (
      previous &&
      previous.retirementRevision === row.retirementRevision &&
      (previous.title !== row.title ||
        previous.reason !== row.reason ||
        previous.replacement !== row.replacement)
    )
      fail("retirement-conflict");
    if (!previous || previous.retirementRevision < row.retirementRevision)
      rows.set(row.ideaId, row);
  }
  return parseRetiredCardReferences([...rows.values()]);
}

/** Keep portable labels/proof when the user deliberately saves or learns a
 * verified external card. These records still do not establish availability;
 * the caller must resolve current content before the queued mutation.
 */
export function rememberPackCard(
  library: Library,
  reference: ExternalCardReference,
  version: PackVersionReference,
): Library {
  const [card] = parseExternalCardReferences([reference]);
  const [release] = parsePackVersionReferences([version]);
  if (decodeEditorialIdentity(card.id, "card").packId !== release.packId)
    fail("owner-mismatch");
  // A newly verified editorial label replaces its earlier display metadata.
  // Backup-to-backup merges separately retain the current unverified label.
  const known = parseExternalCardReferences(library.externalCards);
  const externalCards = parseExternalCardReferences(
    known.some((row) => row.id === card.id)
      ? known.map((row) => (row.id === card.id ? card : row))
      : [...known, card],
  );
  const packVersions = mergePackVersionReferences(library.packVersions, [
    release,
  ]);
  return JSON.stringify(externalCards) ===
    JSON.stringify(library.externalCards) &&
    JSON.stringify(packVersions) === JSON.stringify(library.packVersions)
    ? library
    : { ...library, externalCards, packVersions };
}
