// Structured-evidence migration gaps: gaps.map(({id,errors}) => ({id, fields: errors.map((error) => error.field)})), separate from narrative rights/review records.
import { writeFile } from "node:fs/promises";
import { ideas } from "../src/domain/catalog.ts";
import { stories } from "../src/domain/stories.ts";
import { checks } from "../src/domain/checks.ts";
import { videos } from "../src/domain/videos.ts";
import { provenanceGaps } from "../src/domain/content-provenance.ts";

const items = [...ideas, ...stories, ...checks, ...videos];
const gaps = provenanceGaps(
  items.map((item) => ({ id: item.id, evidence: item })),
);
await writeFile(
  "docs/provenance-gaps.json",
  `${JSON.stringify(
    {
      note: "Runtime content lacks full typed provenance records. Narrative rights and editorial evidence remain in docs/content.md and linked records; missing structured fields do not establish absent rights.",
      records: items.length,
      gaps: gaps.map(({ id, errors }) => ({
        id,
        fields: errors.map((error) => error.field),
      })),
    },
    null,
    2,
  )}\n`,
);
console.log(JSON.stringify({ records: items.length, gaps: gaps.length }));
