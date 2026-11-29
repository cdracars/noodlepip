import { stat, readFile } from "node:fs/promises";
import { ideas } from "../src/domain/catalog.ts";
import { checks } from "../src/domain/checks.ts";
import { stories } from "../src/domain/stories.ts";
import { videos } from "../src/domain/videos.ts";
import { validateContentPack } from "../src/domain/content-pack-validation.ts";
import {
  mediaProvenance,
  mediaProvenanceTargets,
  validateMediaProvenance,
} from "../src/domain/media-provenance.ts";

// Inspect static Metro references without importing MP4/PNG/VTT bytes into Node.
// No network access, rendering, hashing, generated report or library data writes.
const assetSource = await readFile(
  new URL("../src/ui/video-assets.ts", import.meta.url),
  "utf8",
);
const requires = [
  ...assetSource.matchAll(/\brequire\(\s*["']([^"']+)["']\s*\)/g),
].map((match) => match[1]);
const assetPaths = [];
const mappingIssues = [];
for (const request of requires) {
  const path = request.startsWith("../../assets/") ? request.slice(6) : null;
  if (
    !path ||
    path.split("/").some((part) => !part || part === "." || part === "..") ||
    !/\.(?:mp4|png|vtt)$/.test(path)
  ) {
    mappingIssues.push({
      target: request,
      code: "unsupported-static-asset-reference",
      message:
        "Video assets must be literal repository asset paths for this gate.",
    });
  } else {
    assetPaths.push(path);
  }
}
const inventory = { videos, assetPaths: [...new Set(assetPaths)] };
const missingFiles = [];
for (const path of inventory.assetPaths) {
  try {
    const file = await stat(new URL(`../${path}`, import.meta.url));
    if (!file.isFile()) throw new Error("Mapped path is not a file.");
  } catch {
    missingFiles.push({
      target: `asset:${path}`,
      code: "missing-asset-file",
      message: "Mapped asset path is missing or is not a regular file.",
    });
  }
}
const mediaIssues = validateMediaProvenance(inventory, mediaProvenance);
const contentIssues = validateContentPack({ cards: ideas, stories, checks });
const issues = [
  ...mappingIssues,
  ...missingFiles,
  ...mediaIssues,
  ...contentIssues,
];
for (const issue of issues) console.error(JSON.stringify(issue));
console.log(
  JSON.stringify({
    gate: "content-provenance-presence-and-shape",
    scope:
      "Runtime video metadata, mapped lesson assets and their citation URLs; editorial catalog validation is structural only.",
    targets: mediaProvenanceTargets(inventory).length,
    videoMetadata: videos.length,
    mappedAssets: inventory.assetPaths.length,
    distinctRuntimeCitationUrls: new Set(videos.map((video) => video.sourceUrl))
      .size,
    structuredMediaRecords: mediaProvenance.length,
    contentRecords: {
      cards: ideas.length,
      stories: stories.length,
      checks: checks.length,
    },
    issues: issues.length,
    rightsClearance:
      "not assessed; explicit unknown/link-only records remain unknown",
    networkRetrieval:
      "none; carried evidence dates are identified in each record",
  }),
);
if (issues.length) process.exitCode = 1;
