import { parseLibrary, type Library } from "./library.ts";
import {
  parsePersonalIdeas,
  mergePersonalIdeas,
  type PersonalIdea,
} from "./personal-ideas.ts";
import { plainRecordDescriptors } from "./content-pack-types.ts";

export interface PersonalDeck {
  format: "noodlepip.personal-deck";
  version: 1;
  rights: "no-new-license-grant";
  cards: PersonalIdea[];
}
export const personalDeckDeclaration =
  "No new license grant. The app's MIT license does not license this writing.";
export const personalDeckLimits = {
  bytes: 2_000_000,
  characters: 2_000_000,
  cards: 100,
} as const;

function checkTextSize(raw: string) {
  if (raw.length > personalDeckLimits.characters)
    throw new Error(
      "Personal deck text exceeds the 2,000,000-character limit.",
    );
  let bytes = 0;
  for (const character of raw) {
    const point = character.codePointAt(0)!;
    bytes += point < 0x80 ? 1 : point < 0x800 ? 2 : point < 0x10000 ? 3 : 4;
    if (bytes > personalDeckLimits.bytes)
      throw new Error("Personal deck exceeds the 2,000,000-byte file limit.");
  }
}

/** The returned text is the exact file/preview payload, with no timestamp. */
export function serializePersonalDeck(deck: PersonalDeck): string {
  const text = JSON.stringify(parsePersonalDeck(deck), null, 2);
  checkTextSize(text);
  return text;
}

export function readPersonalDeck(raw: string): PersonalDeck {
  checkTextSize(raw);
  try {
    const value: unknown = JSON.parse(raw);
    return parsePersonalDeck(value);
  } catch {
    throw invalidDeck();
  }
}

const cardFields = [
  "id",
  "originId",
  "title",
  "body",
  "prompt",
  "topic",
  "createdAt",
  "updatedAt",
];
const invalidDeck = () =>
  new Error(
    "This is not a supported personal deck. Your library has not changed.",
  );

function fields(
  input: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): Record<string, unknown> {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    throw invalidDeck();
  const descriptors = plainRecordDescriptors(input);
  if (
    !descriptors ||
    Reflect.ownKeys(descriptors).some(
      (key) =>
        typeof key !== "string" || ![...required, ...optional].includes(key),
    )
  )
    throw invalidDeck();
  if (required.some((key) => !Object.hasOwn(descriptors, key)))
    throw invalidDeck();
  const result: Record<string, unknown> = Object.create(null);
  for (const [key, descriptor] of Object.entries(descriptors)) {
    if (!("value" in descriptor)) throw invalidDeck();
    result[key] = descriptor.value;
  }
  return result;
}

/** Unknown inputs are copied from data descriptors before personal validation.
 * No getters, toJSON hooks, or extra private fields enter the portable format. */
export function parsePersonalDeck(input: unknown): PersonalDeck {
  try {
    const envelope = fields(input, ["format", "version", "rights", "cards"]);
    if (
      envelope.format !== "noodlepip.personal-deck" ||
      envelope.version !== 1 ||
      envelope.rights !== "no-new-license-grant"
    )
      throw invalidDeck();
    const list = envelope.cards;
    if (!Array.isArray(list) || Object.getPrototypeOf(list) !== Array.prototype)
      throw invalidDeck();
    const length: unknown = Object.getOwnPropertyDescriptor(
      list,
      "length",
    )?.value;
    if (
      typeof length !== "number" ||
      !Number.isSafeInteger(length) ||
      length < 1 ||
      length > 100
    )
      throw invalidDeck();
    const descriptors = Object.getOwnPropertyDescriptors(list);
    if (Reflect.ownKeys(descriptors).length !== length + 1) throw invalidDeck();
    const cards: Record<string, unknown>[] = [];
    for (let index = 0; index < length; index++) {
      const descriptor = descriptors[index];
      if (!descriptor || !("value" in descriptor)) throw invalidDeck();
      const card = fields(descriptor.value, cardFields, ["sourceAttachment"]);
      const attachment = card.sourceAttachment;
      card.sourceAttachment =
        attachment === undefined || attachment === null
          ? null
          : fields(attachment, ["url"], ["label"]);
      cards.push(card);
    }
    const deck: PersonalDeck = {
      format: "noodlepip.personal-deck",
      version: 1,
      rights: "no-new-license-grant",
      cards: parsePersonalIdeas(cards),
    };
    checkTextSize(JSON.stringify(deck));
    return deck;
  } catch {
    throw invalidDeck();
  }
}

export function createPersonalDeck(
  library: Library,
  selectedIds: readonly string[],
): PersonalDeck {
  if (
    selectedIds.length < 1 ||
    selectedIds.length > 100 ||
    new Set(selectedIds).size !== selectedIds.length
  )
    throw new Error("Select one to 100 distinct personal ideas for this deck.");
  return {
    format: "noodlepip.personal-deck",
    version: 1,
    rights: "no-new-license-grant",
    cards: parsePersonalIdeas(
      selectedIds.map((id) =>
        library.personalIdeas.find((card) => card.id === id),
      ),
    ),
  };
}

/** Destination policy: unrelated references retain order, then this deck's
 * references appear together in file order. Preview orderChanged before save. */
export function importPersonalDeck(
  library: Library,
  input: unknown,
  collectionId: string,
): { library: Library; ideaIds: string[]; orderChanged: boolean } {
  const deck = parsePersonalDeck(input);
  const collection = library.collections.find(
    (entry) => entry.id === collectionId,
  );
  if (!collection)
    throw new Error(
      "Choose an existing destination collection before importing.",
    );
  const merged = mergePersonalIdeas(library.personalIdeas, deck.cards);
  const ideaIds = deck.cards.map((card) => merged.remap.get(card.id)!);
  const selected = new Set(ideaIds);
  const ordered = [
    ...collection.ideaIds.filter((id) => !selected.has(id)),
    ...ideaIds,
  ];
  const orderChanged =
    ordered.length !== collection.ideaIds.length ||
    ordered.some((id, index) => id !== collection.ideaIds[index]);
  const candidate: Library = {
    ...library,
    personalIdeas: merged.personalIdeas,
    collections: orderChanged
      ? library.collections.map((entry) =>
          entry.id === collectionId ? { ...entry, ideaIds: ordered } : entry,
        )
      : library.collections,
  };
  parseLibrary(JSON.stringify(candidate));
  return {
    library:
      JSON.stringify(candidate) === JSON.stringify(library)
        ? library
        : candidate,
    ideaIds,
    orderChanged,
  };
}
