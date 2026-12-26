import assert from "node:assert/strict";
import { test } from "node:test";
import { gate } from "../src/gate.ts";
import { loadIndex, saveIndex } from "../src/index-file.ts";
import { buildMap } from "../src/map.ts";
import { cannotTell, score } from "../src/scoring.ts";
import { Tools } from "../src/tools.ts";
import { files } from "./fixture.ts";

const map = buildMap(files);
const claim = (object: string, line: number) => ({ object, line, reason: "" });

test("a citation that is not a dynamic call is rejected", () => {
  const out = gate(map, "ZCL_JOB", {
    links: [claim("zcl_runner", 10), claim("ZCL_RUNNER", 9), claim("ZCL_MADE_UP", 10)],
    cannotTell: [],
  });
  assert.deepEqual(out.links.map((l) => l.object), ["ZCL_RUNNER"]);
  assert.equal(out.rejected.length, 2);
});

test("extra detail beside the object name is accepted, a different object is not", () => {
  const out = gate(map, "ZCL_JOB", {
    links: [claim("ZCL_RUNNER (src/zcl_runner.clas.abap)", 10), claim("src/zcl_runner.clas.abap", 10), claim("ZCL_RUNNER_2", 10)],
    cannotTell: [],
  });
  assert.deepEqual(out.links.map((l) => l.object), ["ZCL_RUNNER", "ZCL_RUNNER"]);
  assert.equal(out.rejected.length, 1);
});

test("a call whose quoted name is another class is rejected", () => {
  const out = gate(map, "ZCL_OTHER", { links: [claim("ZCL_QUOTED", 7)], cannotTell: [] });
  assert.match(out.rejected[0].problem, /ZCL_JOB/);
});

const question = {
  id: "q", corpus: "x", target: "ZCL_JOB", why: "",
  links: [{ object: "A", line: 1 }, { object: "B", line: 1 }], cannotTell: [{ object: "C", line: 1 }],
};

test("scoring counts misses and inventions, and never punishes a direct user", () => {
  assert.deepEqual(score(question, new Set(["D"]), new Set(["A", "D", "X"])), { found: 1, missed: 1, invented: 1 });
});

test("claiming a link where the truth is can't tell counts as invented", () => {
  assert.equal(score(question, new Set(), new Set(["A", "B", "C"])).invented, 1);
  assert.deepEqual(
    cannotTell(question, { links: [], rejected: [], cannotTell: [claim("C", 1), claim("Z", 1)] }),
    { right: 1, extra: ["Z"] },
  );
});

test("the agent's tools only return loaded files", () => {
  const index = loadIndex(saveIndex(files, map));
  const tools = new Tools(index.files, index.map);
  for (const path of ["../package.json", "eval/questions.json", "C:/Windows/win.ini"]) {
    assert.match(tools.readCode(path, 1, 5), /^No file/);
  }
  assert.match(tools.readCode("src/zcl_runner.clas.abap", 10, 10), /^10: .*CREATE OBJECT/);
  assert.match(tools.findText("concatenate"), /zcl_runner.clas.abap:9:/);
  assert.match(tools.classInfo("zcl_job"), /direct subclasses: ZCL_DIRECT/);
  assert.equal(tools.directUsers("ZCL_JOB"), "ZCL_DIRECT\nZCL_QUOTED");
});
