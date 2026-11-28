import { Resvg } from "@resvg/resvg-js";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const source = await readFile(
  new URL("../assets/noodlepip.svg", import.meta.url),
  "utf8",
);
await mkdir(new URL("../public/", import.meta.url), { recursive: true });
for (const [name, width] of [
  ["icon", 1024],
  ["favicon", 64],
  ["pwa-180", 180],
  ["pwa-192", 192],
  ["pwa-512", 512],
]) {
  const image = new Resvg(source, {
    fitTo: { mode: "width", value: width },
  }).render();
  await writeFile(
    new URL(
      `../${String(name).startsWith("pwa-") ? "public" : "assets"}/${name}.png`,
      import.meta.url,
    ),
    image.asPng(),
  );
}
