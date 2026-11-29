import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";

const directory = new URL("../docs/spec/swarm/", import.meta.url);
const sources = [
  "product-tasks.json",
  "content-tasks.json",
  "platform-tasks.json",
];
const tasks = (
  await Promise.all(
    sources.map(async (file) =>
      JSON.parse(await readFile(new URL(file, directory), "utf8")),
    ),
  )
).flat();
const state = JSON.parse(
  await readFile(new URL("progress.json", directory), "utf8"),
);
const gates = new Set([
  null,
  "decision",
  "device",
  "signing",
  "rights",
  "hosting",
]);
const seams = new Set(["rules", "store", "journey", "device", "research"]);
const nonempty = (value) =>
  typeof value === "string" && value.trim().length > 0;
const referenceText = (
  await Promise.all(
    ["acceptance.md", "../product-spec.md", "hundred-item-push.md"].map(
      (file) => readFile(new URL(`../${file}`, directory), "utf8"),
    ),
  )
).join("\n");
const references = new Set(
  referenceText.match(/\b[GFCLAOSDXPR]\d{1,3}\b/g) ?? [],
);
assert.equal(tasks.length, 240, "Expected 240 remaining-work tasks");
assert.equal(state.version, 1);
const byId = new Map();
const titles = new Set();
for (const task of tasks) {
  assert.match(task.id, /^S\d{3}$/);
  assert(!byId.has(task.id), `Duplicate ID ${task.id}`);
  const title = task.title.trim().toLowerCase();
  assert(!titles.has(title), `Duplicate title ${task.title}`);
  titles.add(title);
  byId.set(task.id, task);
  for (const key of ["area", "title", "outcome", "batch"])
    assert(nonempty(task[key]), `${task.id}: missing ${key}`);
  assert(gates.has(task.gate), `${task.id}: invalid gate`);
  assert(typeof task.gateReason === "string");
  assert(
    task.gate === null || nonempty(task.gateReason),
    `${task.id}: explain gate`,
  );
  assert(seams.has(task.seam), `${task.id}: invalid seam`);
  assert(["small", "medium"].includes(task.effort));
  for (const key of ["acceptance", "files", "specRefs", "dependsOn"])
    assert(
      Array.isArray(task[key]) && task[key].every(nonempty),
      `${task.id}: invalid ${key}`,
    );
  assert(task.acceptance.length >= 1 && task.acceptance.length <= 3);
  assert(task.files.length > 0 && task.specRefs.length > 0);
  assert(
    task.specRefs.every((reference) => references.has(reference)),
    `${task.id}: unknown specification reference`,
  );
  for (const file of task.files)
    assert(
      !file.startsWith("/") && !file.includes("..") && !file.includes(":"),
      `${task.id}: repo-relative files only`,
    );
}
for (let number = 1; number <= 240; number++)
  assert(
    byId.has(`S${String(number).padStart(3, "0")}`),
    `Missing task ${number}`,
  );
const visiting = new Set();
const visited = new Set();
function visit(id) {
  assert(!visiting.has(id), `Dependency cycle at ${id}`);
  if (visited.has(id)) return;
  visiting.add(id);
  for (const dependency of byId.get(id).dependsOn) {
    assert(byId.has(dependency), `${id}: unknown dependency ${dependency}`);
    visit(dependency);
  }
  visiting.delete(id);
  visited.add(id);
}
tasks.forEach((task) => visit(task.id));
for (const [id, evidence] of Object.entries(state.completed)) {
  assert(byId.has(id), `Unknown completed task ${id}`);
  assert(
    nonempty(evidence.summary) &&
      Array.isArray(evidence.checks) &&
      evidence.checks.length > 0,
    `${id}: completion requires summary and checks`,
  );
}
const claimedFiles = new Set();
const claimedBatches = new Set();
for (const [id, claim] of Object.entries(state.claimed)) {
  assert(
    byId.has(id) && !Object.hasOwn(state.completed, id),
    `Invalid claimed task ${id}`,
  );
  assert(nonempty(claim.owner), `${id}: claimed task needs an owner`);
  const task = byId.get(id);
  assert(
    task.gate === null,
    `${id}: resolve and record its gate before claiming`,
  );
  assert(
    task.dependsOn.every((dependency) =>
      Object.hasOwn(state.completed, dependency),
    ),
    `${id}: finish prerequisites before claiming`,
  );
  assert(!claimedBatches.has(task.batch), `${id}: batch already has an owner`);
  claimedBatches.add(task.batch);
  for (const file of task.files) {
    assert(
      ![...claimedFiles].some(
        (used) =>
          file === used ||
          file.startsWith(`${used}/`) ||
          used.startsWith(`${file}/`),
      ),
      `${id}: overlapping claimed files`,
    );
    claimedFiles.add(file);
  }
}
function status(task) {
  if (Object.hasOwn(state.completed, task.id)) return "complete";
  if (Object.hasOwn(state.claimed, task.id)) return "claimed";
  if (task.gate) return `gated:${task.gate}`;
  if (task.dependsOn.some((id) => !Object.hasOwn(state.completed, id)))
    return "dependency";
  return "ready";
}
const counts = {};
for (const task of tasks)
  counts[status(task)] = (counts[status(task)] ?? 0) + 1;
const [command = "check", argument] = process.argv.slice(2);
if (command === "check")
  console.log(JSON.stringify({ total: tasks.length, counts }));
else if (command === "brief") {
  const task = byId.get(argument);
  assert(task, "Use brief Snnn");
  console.log(
    [
      `Noodlepip ${task.id}: ${task.title}`,
      `Read AGENTS.md, docs/spec/swarm/README.md and the current implementation before editing.`,
      `Outcome: ${task.outcome}`,
      `Status: ${status(task)}. Gate: ${task.gateReason || "none"}. Dependencies: ${task.dependsOn.join(", ") || "none"}.`,
      `Owned candidate files (root must confirm exclusive ownership): ${task.files.join(", ")}.`,
      `Acceptance:\n${task.acceptance.map((item) => `- ${item}`).join("\n")}`,
      `Verify at the ${task.seam} seam. Use the agreed public rules, LibraryStore or real journey interfaces; record red/green where applicable.`,
      `Root owns shared-file integration, whole exports and completion evidence. Report changes, tests, objections and limits. Stop on a prerequisite or ownership conflict.`,
    ].join("\n\n"),
  );
} else if (command === "wave") {
  const limit = Number(argument ?? 6);
  assert(
    Number.isInteger(limit) && limit > 0 && limit <= 20,
    "Wave limit must be 1..20; actual host/provider concurrency may be lower",
  );
  const selected = [];
  const files = new Set();
  const batches = new Set();
  for (const id of Object.keys(state.claimed)) {
    const claimed = byId.get(id);
    claimed.files.forEach((file) => files.add(file));
    batches.add(claimed.batch);
  }
  for (const task of tasks) {
    if (status(task) !== "ready" || batches.has(task.batch)) continue;
    if (
      task.files.some((file) =>
        [...files].some(
          (used) =>
            file === used ||
            file.startsWith(`${used}/`) ||
            used.startsWith(`${file}/`),
        ),
      )
    )
      continue;
    selected.push(task.id);
    task.files.forEach((file) => files.add(file));
    batches.add(task.batch);
    if (selected.length === limit) break;
  }
  console.log(
    JSON.stringify({
      proposed: selected,
      note: "Readiness is a planning state. Root reviews source, gates, cross-batch dependencies and actual concurrency before dispatch; this command launches nothing.",
    }),
  );
} else if (command === "render") {
  const escape = (value) =>
    String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
  const lines = [
    "# Remaining-work task index",
    "",
    "Generated with `node scripts/swarm-backlog.mjs render` from the three task files and progress.json. The authoritative details are available through `brief Snnn`. Ready means no recorded prerequisite; it does not grant permission or prove design quality.",
    "",
    `Baseline: ${state.baseline}. Total: 240. States: ${JSON.stringify(counts)}.`,
    "",
    "| ID | Area | Outcome | State | Depends on | Batch |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  const viewFor = (id) =>
    Number(id.slice(1)) <= 80
      ? "product.md"
      : Number(id.slice(1)) <= 160
        ? "content.md"
        : "platform.md";
  for (const task of tasks)
    lines.push(
      `| ${[`[${task.id}](${viewFor(task.id)}#${task.id.toLowerCase()})`, task.area, task.title, status(task), task.dependsOn.join(", ") || "—", task.batch].map(escape).join(" | ")} |`,
    );
  await writeFile(new URL("tasks.md", directory), lines.join("\n") + "\n");
  for (const file of ["product.md", "content.md", "platform.md"]) {
    const details = [
      `# ${file.replace(".md", "")} task criteria`,
      "",
      "Generated from the authoritative JSON and progress; update those sources and run render. These are work items, including research and verification, rather than a count of new independent features.",
      "",
    ];
    for (const task of tasks.filter((item) => viewFor(item.id) === file)) {
      details.push(
        `## ${task.id}`,
        "",
        `**${task.title}**`,
        "",
        task.outcome,
        "",
        ...task.acceptance.map((criterion) => `- ${criterion}`),
        "",
        `State: ${status(task)}. Seam: ${task.seam}. Effort: ${task.effort}. Batch: ${task.batch}.`,
        "",
        `Dependencies: ${task.dependsOn.map((id) => `[${id}](${viewFor(id)}#${id.toLowerCase()})`).join(", ") || "none"}.`,
        "",
        `Gate: ${task.gateReason || "none recorded"}.`,
        "",
        `Candidate ownership: ${task.files.map((path) => `\`${path}\``).join(", ")}.`,
        "",
        `Specification references: ${task.specRefs.join(", ")}.`,
        "",
      );
    }
    await writeFile(new URL(file, directory), details.join("\n"));
  }
  console.log("Wrote task index and product/content/platform criteria views");
} else throw new Error("Commands: check, brief Snnn, wave [1..20], render");
