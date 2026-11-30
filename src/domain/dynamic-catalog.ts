import appConfig from "../../app.json" with { type: "json" };
import bundledIndex from "./bundled-editorial-index.json" with { type: "json" };
import { ideas, type Idea } from "./catalog.ts";
import { stories, type Story } from "./stories.ts";
import { checks, type ComprehensionCheck } from "./checks.ts";
import {
  createEditorialContent,
  type EditorialRevisionDeclaration,
} from "./editorial-content.ts";
import {
  openEditorialArchive,
  encodeEditorialIdentity,
  decodeEditorialIdentity,
  EditorialRevisionError,
  type EditorialIdentity,
  type EditorialReference,
  type EditorialRevision,
  type EditorialSha256,
} from "./editorial-revisions.ts";
import type { PackFile, PackTombstone } from "./pack-file.ts";
import {
  parseContentPackPayload,
  contentPackPayloadLimits,
} from "./content-pack-payload.ts";
import { isContentPackSlug, isReadableText } from "./content-pack-types.ts";

export interface RevisionAssociation {
  readonly revision: number;
  readonly digest: string;
}
export type CardResolution =
  | {
      readonly status: "available";
      readonly idea: Idea;
      readonly reference: EditorialReference;
      readonly editorial: EditorialRevision;
    }
  | {
      readonly status: "retired";
      readonly tombstone: PackTombstone;
      readonly packId: string;
      readonly packTitle: string;
    }
  | { readonly status: "not-installed" | "missing-item" | "missing-revision" };
export interface CardContext {
  readonly reference: EditorialReference;
  readonly packId: string;
  readonly packTitle: string;
  readonly version: string;
  readonly license: "MIT" | "CC0-1.0";
  readonly language: string;
  readonly attribution: { readonly label: string; readonly url: string };
}
export interface DynamicCatalog {
  readonly ideas: readonly Idea[];
  readonly stories: readonly Story[];
  readonly checks: readonly ComprehensionCheck[];
  findIdea(id: string): Idea | undefined;
  findStory(id: string): Story | undefined;
  storyForIdea(id: string): Story | undefined;
  checkForIdea(id: string): ComprehensionCheck | undefined;
  resolveCard(
    id: string,
    association?: RevisionAssociation | null,
  ): CardResolution;
  cardContext(id: string): CardContext | undefined;
}
export interface DynamicCatalogInput {
  /** Files already opened and integrity-checked by parsePackFile/the lifecycle host. */
  readonly packs: readonly PackFile[];
  readonly history: readonly EditorialRevision[];
  readonly retainedIndex: readonly EditorialReference[];
}
export class DynamicCatalogError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(`This content catalog could not be opened (${code}).`);
    this.name = "DynamicCatalogError";
    this.code = code;
  }
}
function copyData(value: unknown, parents = new Set<object>()): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (!value || typeof value !== "object" || parents.has(value))
    throw new DynamicCatalogError("invalid-input");
  parents.add(value);
  let result: unknown;
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype)
      throw new DynamicCatalogError("invalid-input");
    const length: unknown = Object.getOwnPropertyDescriptor(
      value,
      "length",
    )?.value;
    if (
      typeof length !== "number" ||
      !Number.isSafeInteger(length) ||
      length < 0 ||
      Reflect.ownKeys(value).length !== length + 1
    )
      throw new DynamicCatalogError("invalid-input");
    const rows: unknown[] = [];
    for (let index = 0; index < length; index++) {
      const field = Object.getOwnPropertyDescriptor(value, index);
      if (!field || !("value" in field) || !field.enumerable)
        throw new DynamicCatalogError("invalid-input");
      rows.push(copyData(field.value, parents));
    }
    result = rows;
  } else {
    if (![Object.prototype, null].includes(Object.getPrototypeOf(value)))
      throw new DynamicCatalogError("invalid-input");
    const row: Record<string, unknown> = {};
    for (const key of Reflect.ownKeys(value)) {
      const field = Object.getOwnPropertyDescriptor(value, key);
      if (
        typeof key !== "string" ||
        !field ||
        !("value" in field) ||
        !field.enumerable
      )
        throw new DynamicCatalogError("invalid-input");
      Object.defineProperty(row, key, {
        value: copyData(field.value, parents),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    result = row;
  }
  parents.delete(value);
  return result;
}
function copyInput(input: DynamicCatalogInput): DynamicCatalogInput {
  try {
    return copyData(input) as DynamicCatalogInput;
  } catch {
    throw new DynamicCatalogError("invalid-input");
  }
}
function immutable<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) immutable(child);
    Object.freeze(value);
  }
  return value;
}
const reference = ({
  identity,
  revision,
  digest,
}: EditorialRevision): EditorialReference =>
  immutable({ identity, revision, digest });
const qualified = (
  packId: string,
  kind: EditorialIdentity["kind"],
  itemId: string,
) => encodeEditorialIdentity({ packId, kind, itemId });
const key = ({ identity, revision }: EditorialReference) =>
  `${identity.packId}:${identity.kind}:${identity.itemId}:${revision}`;
function mergeEntries(rows: readonly EditorialRevision[]): EditorialRevision[] {
  const entries = new Map<string, EditorialRevision>();
  for (const row of rows) {
    const previous = entries.get(key(row));
    if (
      previous &&
      (previous.digest !== row.digest || previous.text !== row.text)
    )
      throw new EditorialRevisionError("identity-conflict");
    entries.set(key(row), row);
  }
  return [...entries.values()];
}
function historicalTombstone(
  editorial: Record<string, unknown>,
  entry: EditorialRevision,
): boolean {
  if (!Object.hasOwn(editorial, "tombstone")) return false;
  const value = editorial.tombstone;
  if (
    Object.keys(editorial).length !== 1 ||
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  )
    throw new DynamicCatalogError("invalid-history");
  const row = value as Record<string, unknown>;
  if (
    Object.keys(row).sort().join(",") !==
      "itemId,kind,reason,replacement,retirementRevision,title" ||
    row.kind !== entry.identity.kind ||
    row.itemId !== entry.identity.itemId ||
    row.retirementRevision !== entry.revision ||
    typeof row.title !== "string" ||
    !isReadableText(row.title, 120, "single-line") ||
    typeof row.reason !== "string" ||
    !isReadableText(row.reason, 1000, "multiline")
  )
    throw new DynamicCatalogError("invalid-history");
  if (row.replacement !== null) {
    try {
      if (
        typeof row.replacement !== "string" ||
        !row.replacement.startsWith("pack:")
      )
        throw new Error();
      const identity = decodeEditorialIdentity(
        row.replacement,
        entry.identity.kind,
      );
      if (
        identity.kind !== entry.identity.kind ||
        encodeEditorialIdentity(identity) !== row.replacement
      )
        throw new Error();
    } catch {
      throw new DynamicCatalogError("invalid-history");
    }
  }
  return true;
}
function historicalCard(entry: EditorialRevision): Idea | undefined {
  const editorial: Record<string, unknown> = JSON.parse(entry.text);
  // Verified retirement records are identity history, never card prose.
  if (historicalTombstone(editorial, entry)) return undefined;
  const story = editorial.story;
  const card = editorial.card;
  if (
    !story ||
    typeof story !== "object" ||
    Array.isArray(story) ||
    !card ||
    typeof card !== "object" ||
    Array.isArray(card) ||
    Object.keys(editorial).sort().join(",") !== "card,checks,media,story"
  )
    throw new DynamicCatalogError("invalid-history");
  const source = story as Record<string, unknown>;
  const members = source.ideaIds;
  if (
    !Array.isArray(members) ||
    !members.length ||
    members.length > contentPackPayloadLimits.storyCardCount ||
    members.some(
      (id: unknown) => typeof id !== "string" || !isContentPackSlug(id),
    ) ||
    new Set(members).size !== members.length ||
    !members.includes(entry.identity.itemId)
  )
    throw new DynamicCatalogError("invalid-history");
  // A card snapshot retains other story members' identities, not their prose.
  // Validate this card and complete source/check fields without inventing those
  // other cards' missing text. The original ordered membership is checked above
  // and remains intact in entry.text.
  const parsed = parseContentPackPayload({
    formatVersion: 1,
    cards: [card],
    stories: [{ ...source, ideaIds: [entry.identity.itemId] }],
    checks: editorial.checks,
    media: editorial.media,
  });
  const idea = parsed.cards[0];
  if (idea.id !== entry.identity.itemId)
    throw new DynamicCatalogError("invalid-history");
  return { ...idea, id: encodeEditorialIdentity(entry.identity) };
}

/** Open one immutable, verified editorial snapshot without touching private state.
 * Current selectors include the indexed bundle and installed files only. IDs and
 * crosslinks are qualified by ownership, never selected by competing versions.
 * Omitted associations request current text; null means the revision was never
 * recorded. Explicit associations resolve exact verified historical bytes, even
 * when the current item has retired. The host owns removing archive assets on
 * uninstall; a proof-only retained index cannot supply historical prose.
 * This successfully opened pure snapshot has no loading, incompatible or
 * invalid-storage phase. Those states belong to its lifecycle/provider host.
 * Hash verification establishes byte identity, not source rights or accuracy.
 */
export async function openDynamicCatalog(
  input: DynamicCatalogInput,
  sha256: EditorialSha256,
): Promise<DynamicCatalog> {
  const snapshot = copyInput(input);
  const bundle = parseContentPackPayload({
    formatVersion: 1,
    cards: ideas,
    stories,
    checks,
    media: [],
  });
  if (
    new Set(snapshot.packs.map((pack) => pack.manifest.packId)).size !==
    snapshot.packs.length
  )
    throw new DynamicCatalogError("duplicate-pack");
  if (
    snapshot.packs.some((pack) => pack.manifest.packId === "noodlepip-starter")
  )
    throw new DynamicCatalogError("reserved-pack");
  const indexedArchive = await openEditorialArchive(bundledIndex, sha256);
  const declarations = bundledIndex.current.map(
    ({ identity, revision }): EditorialRevisionDeclaration => {
      const kind = identity.kind;
      if (kind !== "card" && kind !== "story" && kind !== "check")
        throw new DynamicCatalogError("bundled-index");
      return { kind, itemId: identity.itemId, revision };
    },
  );
  const bundledEntries = await createEditorialContent(
    bundle,
    "noodlepip-starter",
    declarations,
    sha256,
  );
  for (const entry of bundledEntries)
    if (indexedArchive.lookup(reference(entry)).status !== "available")
      throw new DynamicCatalogError("bundled-index");
  const entries = [...bundledEntries];
  const catalogIdeas = [...bundle.cards];
  const catalogStories = [...bundle.stories];
  const catalogChecks = [...bundle.checks];
  for (const pack of snapshot.packs) {
    entries.push(
      ...(await createEditorialContent(
        pack.payload,
        pack.manifest.packId,
        pack.revisions,
        sha256,
      )),
    );
    const id = (kind: EditorialIdentity["kind"], itemId: string) =>
      qualified(pack.manifest.packId, kind, itemId);
    catalogIdeas.push(
      ...pack.payload.cards.map((card) => ({
        ...card,
        id: id("card", card.id),
      })),
    );
    catalogStories.push(
      ...pack.payload.stories.map((story) => ({
        ...story,
        id: id("story", story.id),
        ideaIds: story.ideaIds.map((cardId) => id("card", cardId)),
      })),
    );
    catalogChecks.push(
      ...pack.payload.checks.map((check) => ({
        ...check,
        id: id("check", check.id),
        ideaId: id("card", check.ideaId),
      })),
    );
  }
  const allEntries = mergeEntries([
    ...(bundledIndex.entries as readonly EditorialRevision[]),
    ...snapshot.history,
    ...entries,
  ]);
  const archive = await openEditorialArchive(
    {
      entries: allEntries,
      current: entries.map(reference),
      retainedIndex: [...bundledIndex.retainedIndex, ...snapshot.retainedIndex],
    },
    sha256,
  );
  const historicalCards = new Map(
    allEntries
      .filter(({ identity }) => identity.kind === "card")
      .flatMap((entry) => {
        const idea = historicalCard(entry);
        return idea ? [[key(entry), idea] as const] : [];
      }),
  );
  const cardEntries = new Map(
    entries
      .filter(({ identity }) => identity.kind === "card")
      .map((entry) => [encodeEditorialIdentity(entry.identity), entry]),
  );
  const result: DynamicCatalog = {
    ideas: catalogIdeas,
    stories: catalogStories,
    checks: catalogChecks,
    findIdea: (id) => catalogIdeas.find((idea) => idea.id === id),
    findStory: (id) => catalogStories.find((story) => story.id === id),
    storyForIdea: (id) =>
      catalogStories.find((story) => story.ideaIds.includes(id)),
    checkForIdea: (id) => catalogChecks.find((check) => check.ideaId === id),
    resolveCard(id, association) {
      let identity: EditorialIdentity;
      try {
        identity = decodeEditorialIdentity(id, "card");
        if (identity.kind !== "card") return { status: "missing-item" };
      } catch {
        return { status: "missing-item" };
      }
      if (association === null) return { status: "missing-revision" };
      if (association !== undefined) {
        try {
          const requested = {
            identity,
            revision: association.revision,
            digest: association.digest,
          };
          const result = archive.lookup(requested);
          if (result.status !== "available")
            return { status: "missing-revision" };
          const idea = historicalCards.get(key(result.entry));
          return idea
            ? immutable({
                status: "available",
                idea,
                editorial: result.entry,
                reference: reference(result.entry),
              })
            : { status: "missing-revision" };
        } catch {
          return { status: "missing-revision" };
        }
      }
      if (
        identity.packId !== "noodlepip-starter" &&
        !snapshot.packs.some((pack) => pack.manifest.packId === identity.packId)
      )
        return { status: "not-installed" };
      const pack = snapshot.packs.find(
        (pack) => pack.manifest.packId === identity.packId,
      );
      const tombstone = pack?.tombstones.find(
        (entry) => entry.kind === "card" && entry.itemId === identity.itemId,
      );
      if (pack && tombstone)
        return immutable({
          status: "retired",
          tombstone,
          packId: identity.packId,
          packTitle: pack.manifest.title,
        });
      const idea = catalogIdeas.find((idea) => idea.id === id);
      const editorial = cardEntries.get(id);
      return idea && editorial
        ? immutable({
            status: "available",
            idea,
            editorial,
            reference: reference(editorial),
          })
        : { status: "missing-item" };
    },
    cardContext(id) {
      const entry = cardEntries.get(id);
      const pack = snapshot.packs.find(
        (pack) => pack.manifest.packId === entry?.identity.packId,
      );
      if (entry && pack)
        return immutable({
          reference: reference(entry),
          packId: pack.manifest.packId,
          packTitle: pack.manifest.title,
          version: pack.manifest.version,
          license: pack.manifest.license,
          language: pack.language,
          attribution: pack.attribution,
        });
      return entry
        ? immutable({
            reference: reference(entry),
            packId: "noodlepip-starter",
            packTitle: "Noodlepip starter",
            version: appConfig.expo.version,
            license: "MIT",
            language: "en",
            attribution: {
              label: "Noodlepip original editorial content",
              url: "https://github.com/cdracars/noodlepip",
            },
          })
        : undefined;
    },
  };
  return immutable(result);
}
