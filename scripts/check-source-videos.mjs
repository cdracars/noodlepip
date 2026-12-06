// Manual, metadata-only check of curated source video entries. Never part of npm run check.
// Requests only YouTube oEmbed JSON. Video/thumbnail/transcript URLs and returned html are never followed.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { Buffer } from "node:buffer";
import { createServer } from "node:http";
import assert from "node:assert/strict";
import { videos, publisherVideoId } from "../src/domain/videos.ts";

const OEMBED_ENDPOINT = "https://www.youtube.com/oembed";
const TIMEOUT_MS = 10000;
const MAX_BODY_BYTES = 65536;

// Recorded snapshot copied from docs/media-provenance.md, "Curated publisher videos" (see entry-specific check dates).
// Titles are YouTube titles, not the editorial VideoLesson.title. Handles are the oEmbed author_url paths.
const RECORDED_SNAPSHOTS = {
  "source-natural-selection": {
    title:
      "Natural Selection and the Rock Pocket Mouse — HHMI BioInteractive Video",
    authorHandle: "@biointeractive",
  },
  "source-webb-infrared": {
    title: "Webb's infrared universe",
    authorHandle: "@EuropeanSpaceAgency",
  },
  "source-accessible-contrast": {
    title: "Web Accessibility Perspectives: Colors with Good Contrast",
    authorHandle: "@w3c-wai",
  },
  "source-high-plains-groundwater": {
    title: "Water-level Change in the High Plains Aquifer System",
    authorHandle: "@usgs",
  },
};

// Fixture-only entries. Their IDs are synthetic and never reach the live endpoint.
const FIXTURE_ENTRIES = [
  { id: "fixture-ok", youtubeId: "FIXTUREOK01" },
  { id: "fixture-network-error", youtubeId: "FIXTURENET1" },
  { id: "fixture-drift", youtubeId: "FIXTUREDRF1" },
  { id: "fixture-author-drift", youtubeId: "FIXTUREAUT1" },
  { id: "fixture-invalid-author", youtubeId: "FIXTUREBAD1" },
  { id: "fixture-unavailable", youtubeId: "FIXTUREUNV1" },
  { id: "fixture-redirect", youtubeId: "FIXTUREREDR1" },
];
const FIXTURE_SNAPSHOTS = {
  "fixture-author-drift": {
    title: "Fixture ok title",
    authorHandle: "@fixture-ok",
  },
  "fixture-invalid-author": {
    title: "Fixture ok title",
    authorHandle: "@fixture-ok",
  },
  "fixture-ok": { title: "Fixture ok title", authorHandle: "@fixture-ok" },
  "fixture-network-error": {
    title: "Fixture network title",
    authorHandle: "@fixture-net",
  },
  "fixture-drift": {
    title: "Fixture drift title",
    authorHandle: "@fixture-drift",
  },
  "fixture-unavailable": {
    title: "Fixture unavailable title",
    authorHandle: "@fixture-unv",
  },
  "fixture-redirect": {
    title: "Fixture redirect title",
    authorHandle: "@fixture-redir",
  },
};

const args = process.argv.slice(2);
const seenOptions = new Set();
for (let index = 0; index < args.length; index++) {
  const option = args[index];
  if (!["--fixture", "--output"].includes(option) || seenOptions.has(option))
    throw new Error(`Unknown or repeated option: ${option}`);
  seenOptions.add(option);
  if (option === "--output") {
    const path = args[++index];
    if (!path || path.startsWith("--"))
      throw new Error("--output needs a path.");
  }
}
const fixture = args.includes("--fixture");
const outputIndex = args.indexOf("--output");
const output =
  outputIndex >= 0
    ? args[outputIndex + 1]
    : `.expo/source-video-health/${fixture ? "fixture" : "candidate"}.json`;
if (!output) throw new Error("--output needs a path.");

function normalizeTitle(title) {
  // Typographic quote variants are not content changes; other characters compare exactly.
  return title
    .normalize("NFC")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function parseHandle(authorUrl) {
  const parsed = URL.parse(authorUrl);
  if (!parsed) return undefined;
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "www.youtube.com" ||
    parsed.username ||
    parsed.password ||
    !/^\/@[^/]+$/.test(parsed.pathname)
  )
    return undefined;
  return parsed.pathname.slice(1);
}

async function readBounded(response) {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      const error = new Error("body too large");
      error.code = "body-too-large";
      throw error;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function checkEntry(entry, endpoint, snapshot) {
  const retrievedAt = new Date().toISOString();
  const base = {
    id: entry.id,
    youtubeId: entry.youtubeId,
    retrievedAt,
    expected: snapshot ?? null,
  };
  const result = (status, extra) => ({
    ...base,
    status,
    httpStatus: null,
    observed: null,
    note: null,
    ...extra,
  });

  const requestUrl = new URL(endpoint);
  requestUrl.searchParams.set(
    "url",
    `https://www.youtube.com/watch?v=${entry.youtubeId}`,
  );
  requestUrl.searchParams.set("format", "json");

  let response;
  try {
    response = await fetch(requestUrl, {
      redirect: "manual",
      headers: {
        Accept: "application/json",
        "User-Agent": "SourceVideoHealthCheck/1.0",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return result("network-error", { note: "Request failed or timed out." });
  }

  const httpStatus = response.status;
  if (httpStatus >= 300 && httpStatus < 400) {
    await response.body?.cancel();
    return result("unavailable", {
      httpStatus,
      note: "Redirect refused; not followed.",
    });
  }
  if (!response.ok) {
    await response.body?.cancel();
    return result("unavailable", { httpStatus, note: `HTTP ${httpStatus}.` });
  }

  let json;
  try {
    json = JSON.parse(await readBounded(response));
  } catch (error) {
    if (error?.code === "body-too-large")
      return result("network-error", {
        httpStatus,
        note: `Body exceeded ${MAX_BODY_BYTES} bytes.`,
      });
    if (error instanceof SyntaxError)
      return result("invalid-response", {
        httpStatus,
        note: "Body is not JSON.",
      });
    return result("network-error", { httpStatus, note: "Body read failed." });
  }

  const authorHandle =
    typeof json?.author_url === "string"
      ? parseHandle(json.author_url)
      : undefined;
  if (typeof json?.title !== "string" || authorHandle === undefined)
    return result("invalid-response", {
      httpStatus,
      note: "Missing string title or YouTube @handle author_url.",
    });

  const observed = {
    title: json.title,
    authorName: typeof json.author_name === "string" ? json.author_name : null,
    authorHandle,
  };
  if (!snapshot)
    return result("unknown", {
      httpStatus,
      observed,
      note: "No recorded snapshot to compare.",
    });

  const titleMatches =
    normalizeTitle(observed.title) === normalizeTitle(snapshot.title);
  const handleMatches =
    observed.authorHandle.toLowerCase() === snapshot.authorHandle.toLowerCase();
  const mismatches = [
    titleMatches ? null : "title",
    handleMatches ? null : "author handle",
  ].filter(Boolean);
  return result(mismatches.length === 0 ? "ok" : "drift", {
    httpStatus,
    observed,
    note: mismatches.length === 0 ? null : `Differs: ${mismatches.join(", ")}.`,
  });
}

let server;
const requestedPaths = [];
try {
  let endpoint;
  let entries;
  let snapshots;
  if (fixture) {
    server = createServer((request, response) => {
      const url = new URL(request.url, "http://127.0.0.1");
      requestedPaths.push(url.pathname);
      const watch = publisherVideoId(url.searchParams.get("url") ?? "");
      if (url.pathname !== "/oembed") return response.writeHead(404).end();
      if (watch === "FIXTURENET1") return request.socket.destroy();
      if (watch === "FIXTUREUNV1") return response.writeHead(404).end();
      if (watch === "FIXTUREREDR1")
        return response
          .writeHead(302, { Location: "http://169.254.169.254/latest/" })
          .end();
      const body = {
        type: "video",
        version: "1.0",
        provider_name: "YouTube",
        title:
          watch === "FIXTUREDRF1"
            ? "Fixture drifted title"
            : "Fixture ok title",
        author_name: "Fixture channel",
        author_url:
          watch === "FIXTUREBAD1"
            ? "not a URL"
            : watch === "FIXTUREAUT1"
              ? "https://www.youtube.com/@different-author"
              : watch === "FIXTUREDRF1"
                ? "https://www.youtube.com/@fixture-drift"
                : "https://www.youtube.com/@fixture-ok",
        html: '<iframe src="https://www.youtube.com/embed/FIXTUREOK01"></iframe>',
      };
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify(body));
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    endpoint = `http://127.0.0.1:${server.address().port}/oembed`;
    assert.equal(new URL(endpoint).hostname, "127.0.0.1");
    entries = FIXTURE_ENTRIES;
    snapshots = FIXTURE_SNAPSHOTS;
  } else {
    endpoint = OEMBED_ENDPOINT;
    entries = videos
      .filter((video) => video.kind === "source")
      .map((video) => {
        assert.equal(publisherVideoId(video.sourceUrl), video.youtubeId);
        return { id: video.id, youtubeId: video.youtubeId };
      });
    snapshots = RECORDED_SNAPSHOTS;
  }

  const results = [];
  for (const entry of entries) {
    results.push(await checkEntry(entry, endpoint, snapshots[entry.id]));
  }

  if (fixture) {
    assert.deepEqual(
      results.map((result) => result.status),
      [
        "ok",
        "network-error",
        "drift",
        "drift",
        "invalid-response",
        "unavailable",
        "unavailable",
      ],
    );
    assert.equal(results[3].note, "Differs: author handle.");
    assert.equal(results[5].httpStatus, 404);
    assert.equal(results[6].httpStatus, 302);
    assert(requestedPaths.every((path) => path === "/oembed"));
  }

  const serialized = `${JSON.stringify({ generatedAt: new Date().toISOString(), mode: fixture ? "fixture" : "live", endpoint, results }, null, 2)}\n`;
  if (fixture) assert(!serialized.includes("<iframe"));
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, serialized);
  console.log(JSON.stringify({ output, checked: results.length, fixture }));
  process.exitCode =
    fixture || results.every((result) => result.status === "ok") ? 0 : 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
}
