import { Resvg } from "@resvg/resvg-js";
import { readFile, writeFile } from "node:fs/promises";

const source = await readFile(
  new URL("../assets/noodlepip.svg", import.meta.url),
  "utf8",
);
for (const [name, width] of [
  ["icon", 1024],
  ["favicon", 64],
]) {
  const image = new Resvg(source, {
    fitTo: { mode: "width", value: width },
  }).render();
  await writeFile(
    new URL(`../assets/${name}.png`, import.meta.url),
    image.asPng(),
  );
}
