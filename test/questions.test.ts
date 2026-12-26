import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { loadCorpus, ROOT } from "../src/corpus.ts";
import { buildMap } from "../src/map.ts";
import { loadQuestions } from "../src/questions.ts";

const missing = !existsSync(join(ROOT, "corpora", "abapgit", "src"));

test("every answer points at a real dynamic call, and every target exists or is marked new", { skip: missing }, () => {
  const questions = loadQuestions();
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
  for (const corpus of new Set(questions.map((q) => q.corpus))) {
    const files = loadCorpus(corpus);
    const objects = new Set(files.map((f) => f.object));
    const map = buildMap(files);
    for (const q of questions.filter((x) => x.corpus === corpus)) {
      assert.equal(objects.has(q.target), !q.newClass, q.id);
      for (const p of [...q.links, ...q.cannotTell]) {
        assert.ok(
          map.dynamic.some((d) => d.object === p.object && d.startLine <= p.line && p.line <= d.endLine),
          `${q.id}: ${p.object}:${p.line}`,
        );
      }
    }
  }
});
