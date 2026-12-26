// Usage: npm run demo -- <question id>. Shows the simple methods beside the agent's saved answer.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadCorpus, ROOT } from "./corpus.ts";
import { gate } from "./gate.ts";
import { buildMap } from "./map.ts";
import { codeMap, textSearch } from "./methods.ts";
import { loadQuestions } from "./questions.ts";

const questions = loadQuestions();
const q = questions.find((x) => x.id === (process.argv[2] ?? "handler-tabl"));
if (!q) {
  console.error(`Unknown question. Choose one of:\n  ${questions.map((x) => x.id).join("\n  ")}`);
  process.exit(1);
}
const files = loadCorpus(q.corpus);
const map = buildMap(files);
const show = (names: Set<string>) => (names.size ? [...names].sort().map((n) => `  ${n}`).join("\n") : "  nothing");

console.log(`If ${q.target} changes, what else could break?${q.newClass ? `\n(new class: ${q.newClass})` : ""}`);
console.log(`\nText search finds:\n${show(textSearch(files, q.target))}`);
console.log(`\nThe code map finds:\n${show(codeMap(map, q.target))}`);

const runs = join(ROOT, "eval", "runs");
for (const run of existsSync(runs) ? readdirSync(runs).sort() : []) {
  const saved = join(runs, run, `${q.id}.json`);
  if (!existsSync(saved)) continue;
  const checked = gate(map, q.target, JSON.parse(readFileSync(saved, "utf8")).answer);
  console.log(`\nThe agent adds (saved run ${run}):`);
  if (!checked.links.length && !checked.cannotTell.length) console.log("  nothing");
  for (const [label, list] of [["linked", checked.links], ["can't tell", checked.cannotTell]] as const) {
    for (const c of list) {
      const site = map.dynamic.find((d) => d.object === c.object && d.startLine <= c.line && c.line <= d.endLine)!;
      console.log(`  [${label}] ${c.object}\n    ${site.file}:${site.startLine}\n    ${site.code.slice(0, 100)}\n    ${c.reason}`);
    }
  }
}
