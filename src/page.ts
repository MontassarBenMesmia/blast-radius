// Writes docs/data.json for the results page from the saved runs. Usage: node src/page.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadCorpus, ROOT } from "./corpus.ts";
import { gate, type Claim } from "./gate.ts";
import { buildMap, type CodeMap } from "./map.ts";
import { codeMap, textSearch } from "./methods.ts";
import { loadQuestions } from "./questions.ts";

const RUN = "haiku-1";
const read = (...path: string[]) => JSON.parse(readFileSync(join(ROOT, ...path), "utf8"));
const corpora = read("corpora.json");
const loaded = new Map(["abapgit", "abap2xlsx"].map((c) => {
  const files = loadCorpus(c);
  return [c, { files, map: buildMap(files) }];
}));

function evidence(map: CodeMap, corpus: string, claims: Claim[]) {
  const seen = new Set<string>();
  return claims.filter((c) => !seen.has(c.object) && seen.add(c.object)).map((c) => {
    const site = map.dynamic.find((d) => d.object === c.object && d.startLine <= c.line && c.line <= d.endLine)!;
    const { url, commit } = corpora[corpus];
    return {
      object: c.object,
      reason: c.reason,
      code: site.code.length > 110 ? `${site.code.slice(0, 110)} ...` : site.code,
      place: `${site.file.split("/").at(-1)}, line ${site.startLine}`,
      url: `${url}/blob/${commit}/${site.file}#L${site.startLine}`,
    };
  });
}

const questions = loadQuestions().map((q) => {
  const { files, map } = loaded.get(q.corpus)!;
  const checked = gate(map, q.target, read("eval", "runs", RUN, `${q.id}.json`).answer);
  return {
    id: q.id, corpus: q.corpus, target: q.target, newClass: q.newClass ?? null, why: q.why,
    truth: q.links.map((l) => l.object),
    unsureTruth: q.cannotTell.map((l) => l.object),
    text: [...textSearch(files, q.target)].sort(),
    map: [...codeMap(map, q.target)].sort(),
    links: evidence(map, q.corpus, checked.links),
    unsure: evidence(map, q.corpus, checked.cannotTell),
  };
});
writeFileSync(join(ROOT, "docs", "data.json"), JSON.stringify({ run: RUN, questions }, null, 1) + "\n");
