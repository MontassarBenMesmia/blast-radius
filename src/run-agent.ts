// Usage: npm run agent -- <model> <run name> [question id ...]
// Saves one file per question, so an interrupted run continues where it stopped.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { askAgent } from "./agent.ts";
import { loadCorpus, loadSettings, ROOT } from "./corpus.ts";
import { gate } from "./gate.ts";
import { saveIndex } from "./index-file.ts";
import { buildMap } from "./map.ts";
import { loadQuestions } from "./questions.ts";

const [model, name, ...only] = process.argv.slice(2);
if (!model || !/^[\w-]+$/.test(name ?? "")) throw new Error("Usage: npm run agent -- <model> <run name> [question id ...]");
const outDir = join(ROOT, "eval", "runs", name);
mkdirSync(outDir, { recursive: true });
const todo = loadQuestions().filter(
  (q) => (!only.length || only.includes(q.id)) && !existsSync(join(outDir, `${q.id}.json`)),
);

const temp = mkdtempSync(join(tmpdir(), "blast-index-"));
const maps = new Map([...new Set(todo.map((q) => q.corpus))].map((corpus) => {
  const files = loadCorpus(corpus);
  const map = buildMap(files);
  const path = join(temp, `${corpus}.json`);
  writeFileSync(path, saveIndex([...files, loadSettings(corpus)], map));
  return [corpus, { map, path }];
}));

let failed = 0;
async function worker() {
  for (let q = todo.shift(); q; q = todo.shift()) {
    const { map, path } = maps.get(q.corpus)!;
    try {
      const run = await askAgent(path, model, q.target, q.newClass);
      const checked = gate(map, q.target, run.answer);
      writeFileSync(join(outDir, `${q.id}.json`), JSON.stringify({ id: q.id, ...run, checked }, null, 2) + "\n");
      console.log(`${q.id}: ${checked.links.length} links, ${checked.cannotTell.length} can't tell, ${checked.rejected.length} rejected, ${run.seconds}s`);
    } catch (e) {
      failed++;
      console.error(`${q.id}: ${(e as Error).message}`);
    }
  }
}
await Promise.all([worker(), worker(), worker()]);
rmSync(temp, { recursive: true, force: true });
if (failed) process.exitCode = 1;
