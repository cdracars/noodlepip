// Manual metadata-only link check. Never part of npm run check; stores no page body.
import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { createServer } from "node:http";
import assert from "node:assert/strict";
import { stories } from "../src/domain/stories.ts";
import { checks } from "../src/domain/checks.ts";
import { videos } from "../src/domain/videos.ts";

const fixture = process.argv.includes("--fixture");
const outputIndex = process.argv.indexOf("--output");
const output =
  outputIndex >= 0
    ? process.argv[outputIndex + 1]
    : "docs/source-link-report.json";
if (!output) throw new Error("--output needs a report path.");
let server;
let urls;
if (fixture) {
  server = createServer((request, response) => {
    if (request.url === "/redirect")
      response.writeHead(302, { Location: "/ok" });
    else response.writeHead(request.url === "/missing" ? 404 : 200);
    response.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  urls = [
    `${origin}/ok`,
    `${origin}/missing`,
    `${origin}/redirect`,
    "http://127.0.0.1:1/fails",
    `${origin}/after-failure`,
  ];
} else {
  urls = [
    ...new Set(
      [...stories, ...checks, ...videos]
        .map((item) => item.sourceUrl)
        .filter(Boolean),
    ),
  ];
}
const results = [];
try {
  for (const url of urls) {
    const retrievedAt = new Date().toISOString();
    try {
      const parsed = new URL(url);
      if (
        !fixture &&
        (parsed.protocol !== "https:" ||
          parsed.username ||
          parsed.password ||
          /(^|\.)deepstash\.com$/i.test(parsed.hostname))
      ) {
        results.push({
          url,
          retrievedAt,
          status: null,
          finalUrl: null,
          error:
            "Excluded: only approved credential-free HTTPS sources; Deepstash access is excluded.",
        });
        continue;
      }
      const response = await fetch(url, {
        headers: { "User-Agent": "SourceLinkChecker/1.0", Accept: "text/html" },
        signal: AbortSignal.timeout(10000),
      });
      await response.body?.cancel();
      results.push({
        url,
        retrievedAt,
        status: response.status,
        finalUrl: response.url,
        error: null,
      });
    } catch {
      results.push({
        url,
        retrievedAt,
        status: null,
        finalUrl: null,
        error: "Network request failed or timed out.",
      });
    }
  }
  if (fixture) {
    assert.deepEqual(
      results.map((result) => result.status),
      [200, 404, 200, null, 200],
    );
    assert(results[2].finalUrl.endsWith("/ok"));
    assert(results[3].error);
  }
  await mkdir(dirname(output), { recursive: true });
  await writeFile(
    output,
    `${JSON.stringify({ generatedAt: new Date().toISOString(), fixture, results }, null, 2)}\n`,
  );
  console.log(JSON.stringify({ output, checked: results.length, fixture }));
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
}
