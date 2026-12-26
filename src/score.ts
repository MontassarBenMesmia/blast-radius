// Usage: npm run score. Compares the three simple methods with every saved agent run.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadCorpus, ROOT } from "./corpus.ts";
import { gate } from "./gate.ts";
import { buildMap } from "./map.ts";
import { codeMap, flagEverything, textSearch } from "./methods.ts";
import { loadQuestions, type Question } from "./questions.ts";
import { cannotTell, score, type Score } from "./scoring.ts";

const questions = loadQuestions();
const data = new Map([...new Set(questions.map((q) => q.corpus))].map((c) => {
  const files = loadCorpus(c);
  return [c, { files, map: buildMap(files) }];
}));

const rows: Record<string, Score & { perfect: number }> = {};
const mistakes: Record<string, string[]> = {};
const agentTotals: Record<string, object> = {};

function evaluate(method: string, reportedFor: (q: Question) => Set<string>) {
  const total = { found: 0, missed: 0, invented: 0, perfect: 0 };
  mistakes[method] = [];
  for (const q of questions) {
    const { map } = data.get(q.corpus)!;
    const s = score(q, codeMap(map, q.target), reportedFor(q));
    total.found += s.found;
    total.missed += s.missed;
    total.invented += s.invented;
    if (!s.missed && !s.invented) total.perfect++;
    else mistakes[method].push(`${q.id}: missed ${s.missed}, invented ${s.invented}`);
  }
  rows[method] = total;
}

evaluate("Text search", (q) => textSearch(data.get(q.corpus)!.files, q.target));
evaluate("Code map", (q) => codeMap(data.get(q.corpus)!.map, q.target));
evaluate("Code map, every dynamic call flagged", (q) => flagEverything(data.get(q.corpus)!.map, q.target));

const runsDir = join(ROOT, "eval", "runs");
for (const run of existsSync(runsDir) ? readdirSync(runsDir).sort() : []) {
  const saved = new Map(readdirSync(join(runsDir, run)).map((f) => {
    const r = JSON.parse(readFileSync(join(runsDir, run, f), "utf8"));
    return [r.id as string, r];
  }));
  if (questions.some((q) => !saved.has(q.id))) {
    console.log(`Skipping ${run}: ${saved.size} of ${questions.length} questions answered.`);
    continue;
  }
  const checked = (q: Question) => gate(data.get(q.corpus)!.map, q.target, saved.get(q.id).answer);
  evaluate(`Agent ${run}`, (q) => new Set([
    ...codeMap(data.get(q.corpus)!.map, q.target),
    ...checked(q).links.map((l) => l.object),
  ]));
  const all = [...saved.values()];
  const sum = (key: string) => all.reduce((n, r) => n + r[key], 0);
  const unsure = questions.map((q) => cannotTell(q, checked(q)));
  agentTotals[run] = {
    model: [...new Set(all.map((r) => r.model))].join(", "),
    cannotTellRight: `${unsure.reduce((n, u) => n + u.right, 0)} of ${questions.reduce((n, q) => n + q.cannotTell.length, 0)}`,
    cannotTellExtra: questions.flatMap((q, i) => unsure[i].extra.map((o) => `${q.id}: ${o}`)),
    citationsRejected: questions.reduce((n, q) => n + checked(q).rejected.length, 0),
    averageSeconds: Math.round(sum("seconds") / all.length),
    listPriceUsd: Number(sum("listPriceUsd").toFixed(2)),
  };
}

const total = questions.reduce((n, q) => n + new Set(q.links.map((l) => l.object)).size, 0);
console.log(`\n${questions.length} questions, ${total} hidden links\n`);
console.table(rows);
for (const [method, list] of Object.entries(mistakes)) if (method.startsWith("Agent")) console.log(method, list);
console.log(agentTotals);
writeFileSync(join(ROOT, "eval", "results.json"),
  JSON.stringify({ questions: questions.length, hiddenLinks: total, methods: rows, agentRuns: agentTotals, mistakes }, null, 2) + "\n");
