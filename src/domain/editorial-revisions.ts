import { isContentPackSlug } from "./content-pack-types.ts";

export interface EditorialIdentity {
  readonly packId: string;
  readonly kind: "card" | "check" | "story";
  readonly itemId: string;
}
export interface EditorialReference {
  readonly identity: EditorialIdentity;
  readonly revision: number;
  readonly digest: string;
}
export interface EditorialRevision extends EditorialReference {
  readonly text: string;
}
/** Must compute SHA-256 over exactly these bytes; no normalization or reserialization. */
export type EditorialSha256 = (bytes: Uint8Array) => Promise<string>;
export class EditorialRevisionError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(`Invalid editorial revision: ${code}`);
    this.name = "EditorialRevisionError";
    this.code = code;
  }
}
function fail(code: string): never {
  throw new EditorialRevisionError(code);
}
function unicode(value: string): string {
  if (
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(
      value,
    )
  )
    fail("unicode");
  return value;
}
/** Reads only own data descriptors, never invoking getters. */
function record(value: unknown): Record<string, unknown> {
  try {
    return readRecord(value);
  } catch (error) {
    if (error instanceof EditorialRevisionError) throw error;
    return fail("object");
  }
}
function readRecord(value: unknown): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    fail("object");
  const result: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") fail("property");
    const descriptor = Object.getOwnPropertyDescriptor(value, key)!;
    if (!("value" in descriptor) || !descriptor.enumerable) fail("property");
    result[unicode(key)] = descriptor.value;
  }
  return result;
}
function fields(
  value: unknown,
  names: readonly string[],
): Record<string, unknown> {
  const result = record(value);
  if (
    Object.keys(result).length !== names.length ||
    names.some((name) => !Object.hasOwn(result, name))
  )
    fail("fields");
  return result;
}
function identity(value: unknown): EditorialIdentity {
  const row = fields(value, ["packId", "kind", "itemId"]);
  if (
    typeof row.packId !== "string" ||
    !isContentPackSlug(row.packId) ||
    row.packId === "personal" ||
    row.packId.startsWith("personal-") ||
    typeof row.itemId !== "string" ||
    !isContentPackSlug(row.itemId) ||
    row.itemId.startsWith("personal-") ||
    (row.kind !== "card" && row.kind !== "check" && row.kind !== "story")
  )
    fail("identity");
  return Object.freeze({
    packId: row.packId,
    kind: row.kind,
    itemId: row.itemId,
  });
}
function revision(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0)
    fail("revision");
  return value;
}
function canonical(value: unknown, parents = new Set<object>()): string {
  try {
    return canonicalValue(value, parents);
  } catch (error) {
    if (error instanceof EditorialRevisionError) throw error;
    return fail("json");
  }
}
function canonicalValue(value: unknown, parents: Set<object>): string {
  if (value === null) return "null";
  if (typeof value === "string") return JSON.stringify(unicode(value));
  if (typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("number");
    return JSON.stringify(value);
  }
  if (typeof value !== "object") fail("json");
  if (parents.has(value)) fail("cycle");
  parents.add(value);
  let result: string;
  if (Array.isArray(value)) {
    if (
      Object.getPrototypeOf(value) !== Array.prototype ||
      Reflect.ownKeys(value).length !== value.length + 1
    )
      fail("array");
    const items: string[] = [];
    for (let i = 0; i < value.length; i++) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
      if (!descriptor || !("value" in descriptor) || !descriptor.enumerable)
        fail("array");
      items.push(canonical(descriptor.value, parents));
    }
    result = `[${items.join(",")}]`;
  } else {
    const row = record(value);
    result = `{${Object.keys(row)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(row[key], parents)}`)
      .join(",")}}`;
  }
  parents.delete(value);
  return result;
}
function digest(value: unknown): string {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value))
    fail("digest");
  return value;
}
export async function sealEditorialRevision(
  input: unknown,
  sha256: EditorialSha256,
): Promise<EditorialRevision> {
  const row = fields(input, ["identity", "revision", "editorial"]);
  const owner = identity(row.identity);
  const number = revision(row.revision);
  record(row.editorial);
  const text = canonical(row.editorial);
  return Object.freeze({
    identity: owner,
    revision: number,
    text,
    digest: await hash(text, sha256),
  });
}
export function encodeEditorialIdentity(input: unknown): string {
  const owner = identity(input);
  return owner.packId === "noodlepip-starter"
    ? owner.itemId
    : `pack:${owner.packId}:${owner.kind}:${owner.itemId}`;
}
export function decodeEditorialIdentity(
  input: unknown,
  starterKind: EditorialIdentity["kind"],
): EditorialIdentity {
  if (typeof input !== "string") fail("identity");
  if (!input.includes(":"))
    return identity({
      packId: "noodlepip-starter",
      kind: starterKind,
      itemId: input,
    });
  const parts = input.split(":");
  if (
    parts.length !== 4 ||
    parts[0] !== "pack" ||
    parts[1] === "noodlepip-starter"
  )
    fail("identity");
  return identity({ packId: parts[1], kind: parts[2], itemId: parts[3] });
}
export type EditorialLookup =
  | { readonly status: "unknown" | "missing-revision" | "mismatch" }
  | { readonly status: "available"; readonly entry: EditorialRevision };
export interface EditorialArchive {
  readonly historicalBytes: number;
  lookup(reference: unknown): EditorialLookup;
}
function reference(value: unknown): EditorialReference {
  const row = fields(value, ["identity", "revision", "digest"]);
  return Object.freeze({
    identity: identity(row.identity),
    revision: revision(row.revision),
    digest: digest(row.digest),
  });
}
function pair(row: EditorialReference): string {
  return `${row.identity.packId}:${row.identity.kind}:${row.identity.itemId}:${row.revision}`;
}
function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) fail("array");
  return value;
}
export async function openEditorialArchive(
  input: unknown,
  sha256: EditorialSha256,
): Promise<EditorialArchive> {
  // Snapshot every caller-owned value before the first async digest operation.
  const row = fields(JSON.parse(canonical(input)), [
    "entries",
    "current",
    "retainedIndex",
  ]);
  const entries = list(row.entries).map((value) => {
    const item = fields(value, ["identity", "revision", "digest", "text"]);
    if (typeof item.text !== "string") fail("text");
    let parsed: unknown;
    try {
      parsed = JSON.parse(item.text);
    } catch {
      fail("canonical-text");
    }
    record(parsed);
    if (canonical(parsed) !== item.text) fail("canonical-text");
    return Object.freeze({
      identity: identity(item.identity),
      revision: revision(item.revision),
      digest: digest(item.digest),
      text: item.text,
    });
  });
  const current = list(row.current).map(reference);
  const retained = list(row.retainedIndex).map(reference);
  const byPair = new Map<string, EditorialRevision>();
  for (const entry of entries) {
    if (byPair.has(pair(entry))) fail("duplicate-revision");
    if ((await hash(entry.text, sha256)) !== entry.digest)
      fail("digest-mismatch");
    byPair.set(pair(entry), entry);
  }
  const active = new Set<string>();
  const activeItems = new Set<string>();
  for (const ref of current) {
    const key = pair(ref);
    const itemKey = key.slice(0, key.lastIndexOf(":"));
    if (activeItems.has(itemKey)) fail("duplicate-current");
    activeItems.add(itemKey);
    const entry = byPair.get(key);
    if (!entry || entry.digest !== ref.digest) fail("current-mismatch");
    active.add(key);
  }
  const index = new Map<string, string>();
  for (const ref of retained) {
    const key = pair(ref);
    if (index.has(key)) fail("duplicate-index");
    if (byPair.has(key) && byPair.get(key)!.digest !== ref.digest)
      fail("identity-conflict");
    index.set(key, ref.digest);
  }
  let historicalBytes = new TextEncoder().encode(canonical(retained)).length;
  for (const entry of entries)
    if (!active.has(pair(entry)))
      historicalBytes += new TextEncoder().encode(entry.text).length;
  if (historicalBytes > 8 * 1024 * 1024) fail("byte-limit");
  const digests = new Map(index);
  for (const entry of entries) digests.set(pair(entry), entry.digest);
  const counts = new Map<string, number>();
  for (const key of digests.keys()) {
    const item = key.slice(0, key.lastIndexOf(":"));
    const count = (counts.get(item) ?? 0) + 1;
    if (count > 8) fail("revision-limit");
    counts.set(item, count);
  }
  return Object.freeze({
    historicalBytes,
    lookup(input: unknown): EditorialLookup {
      if (input === null) return Object.freeze({ status: "unknown" });
      const ref = reference(input);
      const key = pair(ref);
      const knownDigest = digests.get(key);
      if (knownDigest !== undefined && knownDigest !== ref.digest)
        return Object.freeze({ status: "mismatch" });
      const entry = byPair.get(key);
      return entry
        ? Object.freeze({ status: "available", entry })
        : Object.freeze({ status: "missing-revision" });
    },
  });
}

async function hash(text: string, sha256: EditorialSha256): Promise<string> {
  let result: unknown;
  try {
    result = await sha256(new TextEncoder().encode(text));
  } catch {
    fail("hash-failed");
  }
  return digest(result);
}
