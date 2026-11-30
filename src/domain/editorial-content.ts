import { parseContentPackPayload } from "./content-pack-payload.ts";
import { plainRecordDescriptors } from "./content-pack-types.ts";
import {
  sealEditorialRevision,
  encodeEditorialIdentity,
  EditorialRevisionError,
  type EditorialIdentity,
  type EditorialRevision,
  type EditorialSha256,
} from "./editorial-revisions.ts";

export interface EditorialRevisionDeclaration {
  readonly kind: EditorialIdentity["kind"];
  readonly itemId: string;
  readonly revision: number;
}

function declaration(input: unknown): EditorialRevisionDeclaration {
  try {
    if (!input || typeof input !== "object") throw new Error();
    const fields = plainRecordDescriptors(input);
    if (!fields || Reflect.ownKeys(fields).length !== 3) throw new Error();
    for (const key of ["kind", "itemId", "revision"])
      if (
        !Object.hasOwn(fields, key) ||
        !("value" in fields[key]) ||
        !fields[key].enumerable
      )
        throw new Error();
    const kind: unknown = fields.kind.value;
    const itemId: unknown = fields.itemId.value;
    const revision: unknown = fields.revision.value;
    if (
      (kind !== "card" && kind !== "story" && kind !== "check") ||
      typeof itemId !== "string"
    )
      throw new Error();
    if (
      typeof revision !== "number" ||
      !Number.isSafeInteger(revision) ||
      revision <= 0
    )
      throw new EditorialRevisionError("revision");
    return { kind, itemId, revision };
  } catch (error) {
    if (error instanceof EditorialRevisionError) throw error;
    throw new EditorialRevisionError("declarations");
  }
}

function declaredRevisions(
  input: unknown,
  count: number,
): EditorialRevisionDeclaration[] {
  try {
    if (
      !Array.isArray(input) ||
      Object.getPrototypeOf(input) !== Array.prototype
    )
      throw new Error();
    const length: unknown = Object.getOwnPropertyDescriptor(
      input,
      "length",
    )?.value;
    if (length !== count || Reflect.ownKeys(input).length !== count + 1)
      throw new Error();
    const rows: EditorialRevisionDeclaration[] = [];
    for (let index = 0; index < count; index++) {
      const field = Object.getOwnPropertyDescriptor(input, index);
      if (!field || !("value" in field) || !field.enumerable) throw new Error();
      rows.push(declaration(field.value));
    }
    return rows;
  } catch (error) {
    if (error instanceof EditorialRevisionError) throw error;
    throw new EditorialRevisionError("declarations");
  }
}

/** Validate and detach a complete payload before starting any digest operation.
 * Entries follow declaration order; card/check context includes the full owning
 * story and its citations. Each card must have one unambiguous story owner.
 * The format has no per-card media links, so every snapshot conservatively
 * includes every declared asset, including its digest and provenance IDs.
 * This seals declarations; it does not authenticate publishers, verify media
 * bytes, compare prior releases or decide whether a revision may be reused.
 * The archive/release-index owner must enforce those separate contracts.
 */
export async function createEditorialContent(
  input: unknown,
  packId: string,
  revisions: readonly EditorialRevisionDeclaration[],
  sha256: EditorialSha256,
): Promise<readonly EditorialRevision[]> {
  const payload = parseContentPackPayload(input);
  const declarations = declaredRevisions(
    revisions,
    payload.cards.length + payload.stories.length + payload.checks.length,
  );
  const declared = new Set(
    declarations.map(({ kind, itemId }) => `${kind}:${itemId}`),
  );
  if (declared.size !== declarations.length)
    throw new EditorialRevisionError("declarations");
  const expected = new Set([
    ...payload.cards.map(({ id }) => `card:${id}`),
    ...payload.stories.map(({ id }) => `story:${id}`),
    ...payload.checks.map(({ id }) => `check:${id}`),
  ]);
  if ([...declared].some((key) => !expected.has(key)))
    throw new EditorialRevisionError("declarations");
  for (const { kind, itemId } of declarations)
    encodeEditorialIdentity({ packId, kind, itemId });
  for (const card of payload.cards)
    if (
      payload.stories.filter((story) => story.ideaIds.includes(card.id))
        .length !== 1
    )
      throw new EditorialRevisionError("ambiguous-story");
  return Object.freeze(
    await Promise.all(
      declarations.map(({ kind, itemId, revision }) => {
        const check = payload.checks.find((check) => check.id === itemId);
        const editorial =
          kind === "card"
            ? {
                card: payload.cards.find((card) => card.id === itemId),
                story: payload.stories.find((story) =>
                  story.ideaIds.includes(itemId),
                ),
                checks: payload.checks.filter(
                  (check) => check.ideaId === itemId,
                ),
                media: payload.media,
              }
            : kind === "story"
              ? {
                  story: payload.stories.find((story) => story.id === itemId),
                  media: payload.media,
                }
              : {
                  check,
                  cardId: check?.ideaId,
                  story: payload.stories.find((story) =>
                    story.ideaIds.includes(check?.ideaId ?? ""),
                  ),
                  media: payload.media,
                };
        return sealEditorialRevision(
          { identity: { packId, kind, itemId }, revision, editorial },
          sha256,
        );
      }),
    ),
  );
}
