import {
  encodeEditorialIdentity,
  type EditorialReference,
} from "./editorial-revisions.ts";
import { isReadableText } from "./content-pack-types.ts";
import { shareableSourceUrl } from "./personal-source.ts";

export const correctionDetailsLimit = 4000;
/** Draft validation never shortens or rewrites the reader's input. */
export function correctionDetailsError(correction: string): string | null {
  if (correction.length > correctionDetailsLimit)
    return "Keep your correction under 4,000 characters. Your full draft is still here.";
  if (!correction.trim())
    return "Write a correction before previewing the report.";
  return isReadableText(correction, correctionDetailsLimit, "multiline")
    ? null
    : "Use valid text in the correction. Your full draft is still here.";
}

/** A verified public selection supplied by the catalog caller, never a Library. */
export interface ContentCorrectionSubject {
  readonly cardId: string;
  readonly title: string;
  readonly reference: EditorialReference;
  readonly citationUrl: string;
}
/** Local report text only. This does not send, save, or authenticate a correction. */
export function formatContentCorrectionReport(
  subject: ContentCorrectionSubject,
  correction: string,
): string {
  const error = correctionDetailsError(correction);
  if (error) throw new Error(error);
  try {
    if (
      subject.reference.identity.kind !== "card" ||
      encodeEditorialIdentity(subject.reference.identity) !== subject.cardId ||
      !Number.isSafeInteger(subject.reference.revision) ||
      subject.reference.revision <= 0 ||
      typeof subject.reference.digest !== "string" ||
      !/^[a-f0-9]{64}$/.test(subject.reference.digest) ||
      !isReadableText(subject.title, 120, "single-line") ||
      !isReadableText(subject.citationUrl, 2048, "single-line") ||
      !shareableSourceUrl(subject.citationUrl)
    )
      throw new Error();
  } catch {
    throw new Error(
      "The public correction context could not be verified. Reopen the current card before reporting.",
    );
  }
  return JSON.stringify(
    {
      format: "noodlepip.content-correction",
      version: 1,
      card: { id: subject.cardId, title: subject.title },
      reference: {
        identity: {
          packId: subject.reference.identity.packId,
          kind: subject.reference.identity.kind,
          itemId: subject.reference.identity.itemId,
        },
        revision: subject.reference.revision,
        digest: subject.reference.digest,
      },
      citationUrl: subject.citationUrl,
      correction,
    },
    null,
    2,
  );
}
