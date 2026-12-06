#!/usr/bin/env node
/** Read-only inventory of bundled public lessons. Never opens app/user storage. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { videos } from "../src/domain/videos.ts";
import {
  activities,
  selectionOutcome,
  redshiftWavelength,
  assessTextContrast,
} from "../src/domain/activities.ts";
import {
  seasonsModel,
  seasonsReferences,
} from "../src/domain/seasons-model.ts";
import { tideLessonReferences } from "../src/domain/tide-lesson.ts";
import { tideModel } from "../src/domain/tide-model.ts";

const root = new URL("../", import.meta.url);
const args = process.argv.slice(2);
const help = `Usage: node scripts/lesson-device-fixture.mjs [--write NAME.json]

Default: print deterministic public lesson fixture JSON to stdout.
--write: create a NEW file only under .expo/lesson-device-fixtures/.
Existing files are never overwritten. No network, renderer, app storage, account
or private library is accessed. --help prints this message.
Requires the repository's Node 24 runtime. This prepares, not passes, device tests.
`;
if (args.length === 1 && args[0] === "--help") {
  process.stdout.write(help);
  process.exit(0);
}
if (
  args.length !== 0 &&
  !(
    args.length === 2 &&
    args[0] === "--write" &&
    /^[a-zA-Z0-9][a-zA-Z0-9-]{0,59}\.json$/.test(args[1])
  )
) {
  process.stderr.write(help);
  process.exit(2);
}
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const packageInfo = JSON.parse(
  await readFile(new URL("package.json", root), "utf8"),
);
const original = videos.filter((video) => video.kind === "original");
assert.equal(
  original.length,
  4,
  "Review fixture scope when bundled originals change.",
);
assert.equal(
  activities.length,
  5,
  "Review fixture scope when bundled labs change.",
);

// Hash source contracts too: equal movie bytes alone cannot identify a lab model.
const sourcePaths = [
  "src/domain/videos.ts",
  "src/domain/activities.ts",
  "src/domain/seasons-model.ts",
  "src/domain/tide-lesson.ts",
  "src/domain/tide-model.ts",
  "src/ui/video-assets.ts",
  "src/ui/learning-activity.tsx",
  "src/ui/learning-video.tsx",
  "src/ui/learning-video.web.tsx",
];
const sourceFiles = await Promise.all(
  sourcePaths.map(async (path) => ({
    path,
    sha256: hash(await readFile(new URL(path, root))),
  })),
);
const mapping = await readFile(new URL("src/ui/video-assets.ts", root), "utf8");
const clips = await Promise.all(
  original.map(async (video) => {
    assert.match(video.asset ?? "", /^[a-z0-9-]+$/);
    const assets = await Promise.all(
      ["mp4", "png", "vtt"].map(async (extension) => {
        const path = `assets/lessons/${video.asset}.${extension}`;
        assert(
          mapping.includes(`../../${path}`),
          `Unmapped lesson asset: ${path}`,
        );
        const bytes = await readFile(new URL(path, root));
        return {
          path,
          bytes: bytes.byteLength,
          sha256: hash(bytes),
          ...(extension === "vtt" ? { text: bytes.toString("utf8") } : {}),
        };
      }),
    );
    return {
      id: video.id,
      ideaId: video.ideaId,
      route: `/watch?id=${encodeURIComponent(video.id)}`,
      title: video.title,
      durationSeconds: video.durationSeconds,
      sourceUrl: video.sourceUrl,
      license: video.license,
      transcriptKind: video.transcriptKind,
      transcript: video.transcript,
      assets,
    };
  }),
);

function initialResult(activity) {
  const values = Object.fromEntries(
    activity.inputs.map((input) => [input.id, input.initialValue]),
  );
  switch (activity.model) {
    case "selection":
      return selectionOutcome({
        initialDarkPercent: Number(values.initialDarkPercent),
        darkSurvival: Number(values.darkSurvival),
        lightSurvival: Number(values.lightSurvival),
      });
    case "redshift":
      return {
        observedMicrometers: redshiftWavelength(
          Number(values.emittedMicrometers),
          Number(values.redshift),
        ),
      };
    case "contrast":
      assert(values.textSize === "normal" || values.textSize === "large");
      return assessTextContrast(
        values.foreground,
        values.background,
        values.textSize,
      );
    case "seasons":
      return seasonsModel({
        tiltDegrees: Number(values.tiltDegrees),
        latitudeDegrees: Number(values.latitudeDegrees),
        dayOfYear: Number(values.dayOfYear),
        distanceAu: Number(values.distanceAu),
      });
    case "tides":
      return tideModel({
        phase: values.phase,
        lunarDistanceRatio: Number(values.lunarDistanceRatio),
      });
    default:
      throw new Error(`Unknown fixture model: ${activity.model}`);
  }
}
const labs = activities.map((activity) => ({
  id: activity.id,
  ideaId: activity.ideaId,
  route: `/activity?id=${encodeURIComponent(activity.id)}`,
  title: activity.title,
  model: activity.model,
  modelLimit: activity.modelLimit,
  sourceUrl: activity.sourceUrl,
  sourceLabel: activity.sourceLabel,
  ...(activity.model === "seasons"
    ? { additionalReferences: seasonsReferences }
    : {}),
  ...(activity.model === "tides"
    ? { additionalReferences: tideLessonReferences }
    : {}),
  inputs: activity.inputs,
  initialResult: initialResult(activity),
}));
const content = {
  format: "noodlepip-lesson-device-fixture",
  version: 1,
  appVersion: packageInfo.version,
  scope:
    "Bundled public original clips and labs only; no publisher embeds or user state.",
  sourceFiles,
  clips,
  labs,
};
const fixture = {
  fixtureSha256: hash(json(content)),
  ...content,
};
if (args.length === 0) process.stdout.write(json(fixture));
else {
  const directory = new URL(".expo/lesson-device-fixtures/", root);
  await mkdir(directory, { recursive: true });
  const output = new URL(args[1], directory);
  await writeFile(output, json(fixture), { encoding: "utf8", flag: "wx" });
  process.stderr.write(`Created ${fileURLToPath(output)}\n`);
}
