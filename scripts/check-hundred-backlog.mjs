import { readFile } from "node:fs/promises";

const file = new URL("../docs/spec/hundred-item-push.md", import.meta.url);
const text = await readFile(file, "utf8");
const items = [...text.matchAll(/^- \[([ x])\] \*\*P(\d{3})\*\* (.+)$/gm)];
const ids = items.map((item) => Number(item[2]));
if (items.length !== 100 || ids.some((id, index) => id !== index + 1)) {
  throw new Error(
    "The hundred-item contract must contain P001–P100 exactly once, in order.",
  );
}
const complete = items.filter((item) => item[1] === "x").length;
console.log(
  JSON.stringify({
    acceptanceOutcomes: 100,
    markedComplete: complete,
    pending: 100 - complete,
  }),
);
console.log(
  "Checkboxes are a recorded review decision; this structural check does not prove implementation or device acceptance.",
);
