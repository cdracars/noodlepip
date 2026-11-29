// Reproducible original lesson artwork. Node 24+, @resvg/resvg-js and an external FFmpeg.
// Example: NOODLEPIP_FFMPEG=/path/to/ffmpeg node scripts/generate-lesson-videos.mjs
import { Resvg } from "@resvg/resvg-js";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { videos } from "../src/domain/videos.ts";
import { assertCaptionTiming } from "../src/domain/video-captions.ts";

const ffmpeg = process.env.NOODLEPIP_FFMPEG || process.argv[2] || "ffmpeg";
const width = 540;
const height = 960;
const fps = 12;
const fixtureKind = process.env.NOODLEPIP_FIXTURE;
if (fixtureKind && !["valid", "invalid"].includes(fixtureKind))
  throw new Error("Unknown generator fixture.");
const directory = new URL(
  fixtureKind ? "../.expo/generator-fixture/" : "../assets/lessons/",
  import.meta.url,
);
await mkdir(directory, { recursive: true });
// NOODLEPIP_ONLY=seasons renders only the named clip; other clips' files are not touched.
const only = process.env.NOODLEPIP_ONLY
  ? new Set(process.env.NOODLEPIP_ONLY.split(",").map((item) => item.trim()))
  : undefined;
const selected = videos.filter(
  (video) => video.kind === "original" && (!only || only.has(video.asset)),
);
const original = fixtureKind
  ? [
      {
        ...videos.find((video) => video.asset === "seasons"),
        id: "fixture-seasons",
        asset: "seasons",
        durationSeconds: 2,
        transcript: [
          {
            start: 0,
            end: fixtureKind === "invalid" ? 3 : 2,
            text: "Fixture.",
          },
        ],
      },
    ]
  : selected;
// A fixture writes only under .expo; canonical lesson bytes are never touched.
for (const video of original) assertCaptionTiming(video);
// Every original clip's cues are checked before any frame is written.
for (const video of videos.filter((item) => item.kind === "original"))
  assertCaptionTiming(video);
// Load one installed font, not the entire system font database for every frame.
// No font software is bundled in the generated media or this repository.
const installedFont = [
  process.env.NOODLEPIP_FONT,
  join(process.env.WINDIR || "C:/Windows", "Fonts", "arial.ttf"),
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  "/System/Library/Fonts/Supplemental/Arial.ttf",
].find((path) => path && existsSync(path));
const resvgOptions = {
  font: {
    loadSystemFonts: !installedFont,
    fontFiles: installedFont ? [installedFont] : [],
    defaultFontFamily: "Arial",
  },
};
const escape = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
function text(value, x, y, size = 24, fill = "#F7F5ED", extra = "") {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Arial, sans-serif" ${extra}>${escape(value)}</text>`;
}
function wrap(value, max = 35) {
  const lines = [];
  let line = "";
  for (const word of value.split(/\s+/)) {
    if (line && `${line} ${word}`.length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}
function paragraph(value, x, y, size, lineHeight, max, fill) {
  return wrap(value, max)
    .map((line, index) => text(line, x, y + index * lineHeight, size, fill))
    .join("");
}
const lerp = (a, b, progress) => a + (b - a) * progress;
const clamp = (value) => Math.min(1, Math.max(0, value));
function selection(time) {
  const filtered = clamp((time - 5) / 3);
  const dark = Math.round(lerp(50, 40, filtered));
  const light = Math.round(lerp(50, 10, filtered));
  let dots = "";
  for (let index = 0; index < 100; index++) {
    const isDark = index < 50;
    const within = index % 50;
    const survives = within < (isDark ? 40 : 10);
    const column = (within % 5) + (isDark ? 0 : 5);
    const row = Math.floor(within / 5);
    dots += `<circle cx="${99 + column * 38}" cy="${256 + row * 31}" r="12" fill="${isDark ? "#63B79B" : "#EAC374"}" opacity="${survives ? 1 : lerp(1, 0.1, filtered)}"/>`;
  }
  const share = dark / (dark + light);
  return `${text("DARK VARIANT", 71, 217, 16, "#90D5B8")}${text("LIGHT VARIANT", 290, 217, 16, "#F1D693")}${dots}
    ${text(`${dark} dark`, 145, 598, 25)}${text(`${light} light`, 338, 598, 25)}
    <rect x="60" y="621" width="420" height="24" rx="12" fill="#EAC374"/>
    <path d="M72 621 H${60 + 420 * share} V645 H72 A12 12 0 0 1 72 621" fill="#63B79B"/>
    ${text(`Dark share: ${Math.round(share * 100)}%`, 270, 680, 23, "#F7F5ED", 'text-anchor="middle"')}`;
}
function wave(x, y, wavelength, amplitude, phase = 0) {
  const points = [];
  for (let offset = 0; offset <= 420; offset += 2)
    points.push(
      `${offset ? "L" : "M"}${x + offset} ${y + Math.sin((offset / wavelength) * Math.PI * 2 + phase) * amplitude}`,
    );
  return points.join(" ");
}
function infrared(time) {
  const redshift = 3 * clamp((time - 5) / 5);
  const observed = 0.5 * (1 + redshift);
  return `${text("EMITTED", 60, 248, 17, "#A9D4F0")}${text("0.50 micrometers", 60, 284, 26)}
    <path d="${wave(60, 350, 70, 35)}" stroke="#A9D4F0" stroke-width="6" fill="none"/>
    ${text("OBSERVED", 60, 435, 17, "#EAC374")}${text(`${observed.toFixed(2)} micrometers`, 60, 471, 26)}
    <path d="${wave(60, 538, 70 * (1 + redshift), 35)}" stroke="#EAC374" stroke-width="6" fill="none"/>
    ${text(`z = ${redshift.toFixed(1)}`, 270, 622, 33, "#F7F5ED", 'text-anchor="middle"')}
    ${text(`0.5 × ${(1 + redshift).toFixed(1)} = ${observed.toFixed(1)} µm`, 270, 675, 25, "#B4C7BC", 'text-anchor="middle"')}`;
}
function luminance(hex) {
  const values = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((value) =>
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
    );
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}
function contrastRatio(background) {
  return (1.05 / (luminance(background) + 0.05)).toFixed(2);
}
function contrast(time) {
  const reveal = clamp((time - 9) / 2);
  return `${text("SAME LABEL, DIFFERENT BACKGROUNDS", 50, 227, 17, "#B4C7BC")}
    <rect x="50" y="250" width="440" height="130" rx="20" fill="#BBBBBB"/>
    ${text("Read this label", 270, 327, 35, "#FFFFFF", 'text-anchor="middle"')}
    ${text(`${contrastRatio("#BBBBBB")}:1 · below 4.5:1`, 270, 420, 25, "#F1D693", 'text-anchor="middle"')}
    <g opacity="${reveal}"><rect x="50" y="460" width="440" height="130" rx="20" fill="#173F35" stroke="#90D5B8" stroke-width="2"/>
    ${text("Read this label", 270, 537, 35, "#FFFFFF", 'text-anchor="middle"')}
    ${text(`${contrastRatio("#173F35")}:1 · above 4.5:1`, 270, 632, 25, "#90D5B8", 'text-anchor="middle"')}</g>
    ${text("Normal-text contrast is one check", 270, 682, 21, "#B4C7BC", 'text-anchor="middle"')}`;
}
function seasons(time) {
  // Model only: the tilt is one fixed screen direction and the orbit is a circle.
  const tilt = (23.5 * Math.PI) / 180;
  const axis = { x: Math.sin(tilt), y: -Math.cos(tilt) };
  const cx = 270;
  const cy = 430;
  const radius = 165;
  // Earth holds the June position until 9 s, glides through the side of the orbit, then holds December from 13 s.
  const progress = clamp((time - 9) / 4);
  const angle = Math.PI / 2 - Math.PI * progress;
  const earth = {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
  const ghosts = [0, Math.PI, Math.PI / 4, (-3 * Math.PI) / 4]
    .map((a) => {
      const gx = cx + radius * Math.cos(a);
      const gy = cy + radius * Math.sin(a);
      return `<line x1="${(gx - axis.x * 34).toFixed(1)}" y1="${(gy - axis.y * 34).toFixed(1)}" x2="${(gx + axis.x * 34).toFixed(1)}" y2="${(gy + axis.y * 34).toFixed(1)}" stroke="#B4C7BC" stroke-width="3" opacity="0.35"/>`;
    })
    .join("");
  const northX = earth.x + axis.x * 52;
  const northY = earth.y + axis.y * 52;
  return `${ghosts}
    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#31453B" stroke-width="2" stroke-dasharray="6 6"/>
    <circle cx="${cx}" cy="${cy}" r="44" fill="#EAC374" opacity="0.15"/>
    <circle cx="${cx}" cy="${cy}" r="30" fill="#EAC374"/>
    ${text("SUN", cx, cy + 5, 14, "#173F35", 'text-anchor="middle"')}
    <circle cx="${earth.x.toFixed(1)}" cy="${earth.y.toFixed(1)}" r="26" fill="#63B79B"/>
    <line x1="${(earth.x - axis.x * 52).toFixed(1)}" y1="${(earth.y - axis.y * 52).toFixed(1)}" x2="${northX.toFixed(1)}" y2="${northY.toFixed(1)}" stroke="#F7F5ED" stroke-width="3"/>
    <circle cx="${northX.toFixed(1)}" cy="${northY.toFixed(1)}" r="5" fill="#A9D4F0"/>
    ${text("N", (earth.x + axis.x * 66).toFixed(1), (earth.y + axis.y * 66 + 5).toFixed(1), 16, "#A9D4F0", 'text-anchor="middle"')}
    <g opacity="${(1 - clamp((time - 9) / 2)).toFixed(2)}">${text("JUNE", cx, 676, 20, "#F7F5ED", 'text-anchor="middle"')}</g>
    <g opacity="${clamp((time - 12) / 1).toFixed(2)}">${text("DECEMBER", cx, 330, 20, "#F7F5ED", 'text-anchor="middle"')}</g>`;
}
function frame(video, time) {
  const cue =
    video.transcript.find((item) => time >= item.start && time < item.end) ||
    video.transcript.at(-1);
  const scene = { selection, infrared, contrast, seasons }[video.asset](time);
  const titles = {
    selection: "How selection changes a population",
    infrared: "Watch a wavelength stretch",
    contrast: "Contrast changes what we can read",
    seasons: "Watch a tilted axis keep its direction",
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="540" height="960" fill="#0E1613"/>
    <rect x="24" y="24" width="492" height="670" rx="28" fill="#18241F" stroke="#31453B"/>
    ${text("NOODLEPIP · ORIGINAL EXPLAINER", 48, 65, 15, "#B4C7BC")}
    ${paragraph(titles[video.asset], 48, 114, 35, 42, 25, "#F7F5ED")}
    ${scene}
    <rect x="24" y="714" width="492" height="208" rx="24" fill="#F7F5ED"/>
    ${paragraph(cue.text, 46, 752, 23, 31, 36, "#173F35")}
    ${text(
      `${
        Math.max(
          0,
          video.transcript.findIndex(
            (item) => time >= item.start && time < item.end,
          ),
        ) + 1
      } / ${video.transcript.length} · SILENT LESSON · CAPTIONS ON`,
      270,
      946,
      13,
      "#B4C7BC",
      'text-anchor="middle"',
    )}
  </svg>`;
}
function vttTime(seconds) {
  return `00:00:${String(seconds).padStart(2, "0")}.000`;
}
async function render(video) {
  const destination = fileURLToPath(new URL(`${video.asset}.mp4`, directory));
  const child = spawn(
    ffmpeg,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-vcodec",
      "png",
      "-framerate",
      String(fps),
      "-i",
      "pipe:0",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-profile:v",
      "baseline",
      "-level",
      "3.0",
      "-movflags",
      "+faststart",
      "-metadata",
      "creation_time=2026-11-29T00:00:00Z",
      destination,
    ],
    { stdio: ["pipe", "ignore", "pipe"] },
  );
  let error = "";
  child.stderr.on("data", (chunk) => {
    error += String(chunk);
  });
  // Fail promptly if the external tool is absent, before writing any artwork.
  await once(child, "spawn");
  const exited = once(child, "exit");
  const first = new Resvg(frame(video, 0), resvgOptions).render().asPng();
  await writeFile(new URL(`${video.asset}.png`, directory), first);
  const vtt =
    "WEBVTT\n\n" +
    video.transcript
      .map(
        (cue, index) =>
          `${index + 1}\n${vttTime(cue.start)} --> ${vttTime(cue.end)}\n${cue.text}\n`,
      )
      .join("\n");
  await writeFile(new URL(`${video.asset}.vtt`, directory), vtt);
  for (let index = 0; index < fps * video.durationSeconds; index++) {
    const png =
      index === 0
        ? first
        : new Resvg(frame(video, index / fps), resvgOptions).render().asPng();
    if (!child.stdin.write(png)) await once(child.stdin, "drain");
  }
  child.stdin.end();
  const [code] = await exited;
  if (code !== 0)
    throw new Error(`FFmpeg failed for ${video.id}: ${error.trim()}`);
  for (const extension of ["mp4", "png", "vtt"]) {
    const bytes = await readFile(
      new URL(`${video.asset}.${extension}`, directory),
    );
    process.stdout.write(
      `${video.asset}.${extension}: ${bytes.length} bytes, SHA256 ${createHash("sha256").update(bytes).digest("hex")}\n`,
    );
  }
}
for (const video of original) await render(video);
