import {
  validateProvenance,
  type ProvenanceRecord,
} from "./content-provenance.ts";
import type { VideoLesson } from "./media-types.ts";
import { publisherVideoId } from "./videos.ts";

export interface MediaProvenanceInventory {
  readonly videos: readonly Pick<
    VideoLesson,
    "id" | "kind" | "sourceUrl" | "asset" | "youtubeId"
  >[];
  readonly assetPaths: readonly string[];
}
export interface MediaProvenanceEntry {
  readonly target: string;
  readonly provenance: unknown;
}
export interface MediaProvenanceIssue {
  readonly target: string;
  readonly code:
    | "missing-provenance"
    | "invalid-provenance"
    | "duplicate-provenance"
    | "unreferenced-provenance"
    | "missing-asset-reference";
  readonly field?: string;
  readonly message: string;
}
/** Exact runtime identities, full asset paths and distinct external citation URLs. */
export function mediaProvenanceTargets(
  inventory: MediaProvenanceInventory,
): readonly string[] {
  return [
    ...new Set([
      ...inventory.videos.map((video) => `video:${video.id}`),
      ...inventory.assetPaths.map((path) => `asset:${path}`),
      ...inventory.videos.map((video) => `source:${video.sourceUrl}`),
    ]),
  ];
}
/** Presence/shape gate only: passing does not grant rights or verify source truth. */
export function validateMediaProvenance(
  inventory: MediaProvenanceInventory,
  records: readonly MediaProvenanceEntry[],
): MediaProvenanceIssue[] {
  const present = new Set(records.map((entry) => entry.target));
  const targets = new Set(mediaProvenanceTargets(inventory));
  const issues: MediaProvenanceIssue[] = [...targets].flatMap((target) =>
    present.has(target)
      ? []
      : [
          {
            target,
            code: "missing-provenance" as const,
            message: `No structured provenance record for ${target}.`,
          },
        ],
  );
  const seen = new Set<string>();
  for (const entry of records) {
    if (seen.has(entry.target))
      issues.push({
        target: entry.target,
        code: "duplicate-provenance",
        message: `Duplicate provenance for ${entry.target}.`,
      });
    seen.add(entry.target);
    if (!targets.has(entry.target))
      issues.push({
        target: entry.target,
        code: "unreferenced-provenance",
        message: `No current media target references ${entry.target}.`,
      });
    for (const error of validateProvenance(entry.provenance))
      issues.push({
        target: entry.target,
        code: "invalid-provenance",
        field: error.field,
        message: error.message,
      });
    if (
      entry.target.startsWith("source:") &&
      typeof entry.provenance === "object" &&
      entry.provenance !== null &&
      "sourceUrl" in entry.provenance &&
      entry.provenance.sourceUrl !== entry.target.slice("source:".length)
    ) {
      issues.push({
        target: entry.target,
        code: "invalid-provenance",
        field: "sourceUrl",
        message: "Citation provenance must identify the exact target URL.",
      });
    }
  }
  const assetPaths = new Set(inventory.assetPaths);
  for (const video of inventory.videos) {
    const record = records.find(
      (entry) => entry.target === `video:${video.id}`,
    )?.provenance;
    if (
      typeof record === "object" &&
      record !== null &&
      "sourceUrl" in record &&
      record.sourceUrl !== video.sourceUrl
    )
      issues.push({
        target: `video:${video.id}`,
        code: "invalid-provenance",
        field: "sourceUrl",
        message:
          "Video evidence must identify this video's exact citation URL.",
      });
    if (
      video.kind === "source" &&
      publisherVideoId(video.sourceUrl) !== video.youtubeId
    )
      issues.push({
        target: `video:${video.id}`,
        code: "invalid-provenance",
        field: "sourceUrl",
        message:
          "Publisher playback identity differs from the recorded citation URL.",
      });
    if (video.kind !== "original" || !video.asset) continue;
    for (const extension of ["mp4", "png", "vtt"]) {
      const path = `assets/lessons/${video.asset}.${extension}`;
      if (!assetPaths.has(path))
        issues.push({
          target: `asset:${path}`,
          code: "missing-asset-reference",
          message: `${video.id} has no static asset reference for ${path}.`,
        });
    }
  }
  return issues;
}

const darwin =
  "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1";
const redshift =
  "https://www.jpl.nasa.gov/edu/resources/lesson-plan/math-of-the-expanding-universe/";
const contrast =
  "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html";
const selectionSource = "https://www.youtube.com/watch?v=sjeSEngKGrg";
const infraredSource = "https://www.youtube.com/watch?v=s-RfPJjPM5Y";
const contrastSource = "https://www.youtube.com/watch?v=Hui87z2Vx8o";
const highPlainsSource = "https://www.youtube.com/watch?v=3rSnf-u0bzc";
const highPlainsEvidence = {
  retrievedAt: "2026-12-06",
  jurisdictionNote:
    "Owner approved this exact unchanged, credited, tap-to-load embed for the U.S. app catalog. USGS embeds the exact upload and YouTube oEmbed matched its title and publisher. See docs/spec/usgs-video-rights-followup.md. Physical playback is a separate check.",
};
const evidenceDate = "2026-11-29";
const carriedEvidence =
  "Evidence date is carried from docs/media-provenance.md (checked/generated 2026-11-29), not a new page retrieval. Structural presence is not jurisdiction-specific rights clearance.";
type RecordedEntry = {
  readonly target: string;
  readonly provenance: ProvenanceRecord;
};
function original(
  target: string,
  id: string,
  description: string,
  sourceUrl: string,
): RecordedEntry {
  return {
    target,
    provenance: {
      id,
      kind: "asset",
      author: "Noodlepip Editorial (AI-assisted)",
      editorialAuthor: "Noodlepip Editorial",
      sourceUrl,
      retrievedAt: evidenceDate,
      license:
        "MIT - Noodlepip original editorial/generated output only; cited source material and rendering tools excluded.",
      attribution:
        "Noodlepip Editorial; original geometry, sequencing, captions and text under root LICENSE.",
      changes: `${description} Independently authored; no publisher frames, audio, transcript or imagery copied. sourceUrl is a conceptual citation, not the author or licensor of this output.`,
      jurisdictionNote: `${carriedEvidence} For local originals this is the documented generation/evidence date. Generator/encoder provenance uncertainties remain in docs/media-provenance.md; this gate does not resolve them.`,
    },
  };
}
function publisherMetadata(
  target: string,
  id: string,
  sourceUrl: string,
  publisher: string,
  evidence?: Pick<ProvenanceRecord, "retrievedAt" | "jurisdictionNote">,
): RecordedEntry {
  return {
    target,
    provenance: {
      id,
      kind: "asset",
      author: `Noodlepip Editorial (viewing guide); ${publisher} (external video)`,
      editorialAuthor: "Noodlepip Editorial",
      sourceUrl,
      retrievedAt: evidenceDate,
      license:
        "MIT - original Noodlepip viewing guide/metadata only. External video remains under publisher/YouTube terms, link/embed only; no redistribution grant recorded.",
      attribution: `${publisher}; external publisher video, not produced by Noodlepip.`,
      changes:
        "Original short viewing guide and summary, not a full publisher transcript. No remote thumbnail, video, audio or captions bundled. Publisher player loads only after explicit action.",
      jurisdictionNote: `${carriedEvidence} Reported oEmbed/publisher cross-check establishes the historical identity/link only, not universal playback or permission to redistribute.`,
      ...evidence,
    },
  };
}
function citation(
  id: string,
  sourceUrl: string,
  author: string,
  license: string,
  evidence?: Pick<ProvenanceRecord, "retrievedAt" | "jurisdictionNote">,
): RecordedEntry {
  return {
    target: `source:${sourceUrl}`,
    provenance: {
      id,
      kind: "asset",
      author,
      editorialAuthor: "Noodlepip Editorial (citation metadata only)",
      sourceUrl,
      retrievedAt: evidenceDate,
      license,
      attribution: author,
      changes:
        "External citation/link only. No source page body, remote image, transcript, recording or publisher video copied into the app by this record.",
      jurisdictionNote: `${carriedEvidence} A citation and a non-empty license field do not establish a redistribution right. Refer to the original publisher and documented scope before reuse.`,
      ...evidence,
    },
  };
}
/** Explicit reviewed inventory, deliberately not generated from the live video list.
 * A new entry, URL or mapped asset must receive its own evidence decision.
 * These explicit records cover runtime media targets; supplementary narrative citations
 * remain in docs/media-provenance.md and are not newly retrieved by this gate.
 */
export const mediaProvenance: readonly RecordedEntry[] = [
  original(
    "video:video-seasons",
    "media-video-seasons",
    "Original axial-tilt lesson metadata, storyboard and captions; render evidence in docs/media-provenance.md.",
    "https://spaceplace.nasa.gov/seasons/en/",
  ),
  ...["mp4", "png", "vtt"].map((extension) =>
    original(
      `asset:assets/lessons/seasons.${extension}`,
      `asset-seasons-${extension}`,
      "Original generated seasons geometry and editorial captions; exact render/tool/hash evidence in docs/media-provenance.md.",
      "https://spaceplace.nasa.gov/seasons/en/",
    ),
  ),
  citation(
    "citation-seasons",
    "https://spaceplace.nasa.gov/seasons/en/",
    "NASA Space Place",
    "External conceptual citation only. Publisher source rights are not relicensed; no page text, image, recording or third-party translation is bundled by this record.",
  ),
  original(
    "video:video-selection",
    "media-video-selection",
    "Metadata, transcript and four-scene illustrative selection lesson.",
    darwin,
  ),
  original(
    "video:video-infrared",
    "media-video-infrared",
    "Metadata, transcript and four-scene wavelength-stretching lesson.",
    redshift,
  ),
  original(
    "video:video-contrast",
    "media-video-contrast",
    "Metadata, transcript and four-scene text-contrast lesson.",
    contrast,
  ),
  publisherMetadata(
    "video:source-natural-selection",
    "media-source-natural-selection",
    selectionSource,
    "HHMI BioInteractive (biointeractive)",
  ),
  publisherMetadata(
    "video:source-webb-infrared",
    "media-source-webb-infrared",
    infraredSource,
    "European Space Agency / ATG medialab",
  ),
  publisherMetadata(
    "video:source-accessible-contrast",
    "media-source-accessible-contrast",
    contrastSource,
    "W3C Web Accessibility Initiative (WAI)",
  ),
  publisherMetadata(
    "video:source-high-plains-groundwater",
    "media-source-high-plains-groundwater",
    highPlainsSource,
    "U.S. Geological Survey, Office of Communications",
    highPlainsEvidence,
  ),
  original(
    "asset:assets/lessons/selection.mp4",
    "asset-selection-mp4",
    "Silent generated MP4 of original selection geometry and burned captions.",
    darwin,
  ),
  original(
    "asset:assets/lessons/selection.png",
    "asset-selection-poster",
    "Generated poster of original selection geometry and captions.",
    darwin,
  ),
  original(
    "asset:assets/lessons/selection.vtt",
    "asset-selection-captions",
    "Generated WebVTT from original selection transcript in videos.ts.",
    darwin,
  ),
  original(
    "asset:assets/lessons/infrared.mp4",
    "asset-infrared-mp4",
    "Silent generated MP4 of original drawn wavelength geometry and burned captions.",
    redshift,
  ),
  original(
    "asset:assets/lessons/infrared.png",
    "asset-infrared-poster",
    "Generated poster of original drawn wavelength geometry and captions.",
    redshift,
  ),
  original(
    "asset:assets/lessons/infrared.vtt",
    "asset-infrared-captions",
    "Generated WebVTT from original infrared transcript in videos.ts.",
    redshift,
  ),
  original(
    "asset:assets/lessons/contrast.mp4",
    "asset-contrast-mp4",
    "Silent generated MP4 of original contrast panels and burned captions.",
    contrast,
  ),
  original(
    "asset:assets/lessons/contrast.png",
    "asset-contrast-poster",
    "Generated poster of original contrast panels and captions.",
    contrast,
  ),
  original(
    "asset:assets/lessons/contrast.vtt",
    "asset-contrast-captions",
    "Generated WebVTT from original contrast transcript in videos.ts.",
    contrast,
  ),
  citation(
    "citation-darwin",
    darwin,
    "Charles Darwin; hosted transcription at Darwin Online",
    "Unknown for the hosted transcription/site; external citation only, no redistribution grant recorded.",
  ),
  citation(
    "citation-jpl-redshift",
    redshift,
    "NASA / Jet Propulsion Laboratory education",
    "Unknown for this page and any contractor assets; external citation only, no redistribution grant recorded.",
  ),
  citation(
    "citation-w3c-contrast",
    contrast,
    "W3C Web Accessibility Initiative (WAI)",
    "Unknown for this source's individual materials in this structured record; external citation only, no redistribution grant recorded.",
  ),
  citation(
    "citation-hhmi-video",
    selectionSource,
    "HHMI BioInteractive (biointeractive)",
    "Publisher/YouTube terms as documented; linked embed only, underlying redistribution license not established.",
  ),
  citation(
    "citation-esa-video",
    infraredSource,
    "European Space Agency / ATG medialab",
    "ESA Standard Licence identified by docs/media-provenance.md and YouTube player terms; linked embed only, no MIT relicensing or redistribution grant recorded.",
  ),
  citation(
    "citation-w3c-video",
    contrastSource,
    "W3C Web Accessibility Initiative (WAI)",
    "W3C/publisher and YouTube player terms as documented; linked embed only, underlying redistribution license not established.",
  ),
  citation(
    "citation-high-plains-groundwater",
    highPlainsSource,
    "U.S. Geological Survey, Office of Communications",
    "YouTube player terms — unchanged, credited embed only.",
    highPlainsEvidence,
  ),
];
