import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

const root = resolve("dist");
/** @param {string} directory @returns {Promise<string[]>} */
async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory()
        ? walk(join(directory, entry.name))
        : [join(directory, entry.name)],
    ),
  );
  return nested.flat();
}
const files = (await walk(root))
  .filter(
    (file) =>
      !file.endsWith(".map") &&
      relative(root, file) !== "sw.js" &&
      !relative(root, file)
        .split(sep)
        .some((part) => part.startsWith(".")),
  )
  .sort();
const hash = createHash("sha256");
hash.update(await readFile(new URL(import.meta.url)));
for (const file of files) {
  hash.update(relative(root, file));
  hash.update(await readFile(file));
}
const version = hash.digest("hex").slice(0, 20);
const urls = files.map(
  (file) =>
    "/" + relative(root, file).split(sep).map(encodeURIComponent).join("/"),
);
const worker = `
const CACHE = ${JSON.stringify("noodlepip-static-" + version)};
const FILES = ${JSON.stringify(urls)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (/^noodlepip-static-[0-9a-f]{20}$/.test(key) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'NOODLEPIP_REPAIR_OFFLINE' || !event.ports[0]) return;
  const reply = event.ports[0];
  event.waitUntil((async () => {
    try {
      // Cache.addAll commits this fixed bundled batch only after every fetch succeeds.
      await (await caches.open(CACHE)).addAll(FILES);
      reply.postMessage({ repaired: true });
    } catch {
      reply.postMessage({ repaired: false });
    } finally { reply.close(); }
  })());
});
async function videoRange(response, range) {
  const match = /^bytes=([0-9]*)-([0-9]*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return response;
  const bytes = await response.arrayBuffer();
  const size = bytes.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  }
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let cachePath = url.pathname;
    try { cachePath = url.pathname.split('/').map(part => encodeURIComponent(decodeURIComponent(part))).join('/'); } catch {}
    const direct = await cache.match(cachePath, { ignoreSearch: true });
    if (direct) {
      const range = event.request.headers.get('Range');
      if (range && (cachePath.endsWith('.mp4') || cachePath.endsWith('.webm'))) return videoRange(direct, range);
      return direct;
    }
    if (event.request.mode === 'navigate') {
      const cleanPath = cachePath.endsWith('/') ? cachePath.slice(0, -1) : cachePath;
      const pathname = cleanPath === '' ? '/index.html' : cleanPath + '.html';
      const page = await cache.match(pathname);
      if (page) return page;
      try { return await fetch(event.request); } catch {
        return await cache.match('/%2Bnot-found.html') || Response.error();
      }
    }
    return fetch(event.request);
  })());
});
`;
await writeFile(join(root, "sw.js"), worker);
console.log(
  `Offline cache ${version}: ${urls.length} static files. Existing clients keep their active version until closed.`,
);
