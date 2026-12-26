import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMap } from "../src/map.ts";
import { codeMap, flagEverything, textSearch } from "../src/methods.ts";
import { files } from "./fixture.ts";

const map = buildMap(files);

test("the obvious approaches miss a class name built at runtime", () => {
  assert.ok(!textSearch(files, "ZCL_JOB").has("ZCL_RUNNER"));
  assert.ok(!codeMap(map, "ZCL_JOB").has("ZCL_RUNNER"));
  assert.ok(flagEverything(map, "ZCL_JOB").has("ZCL_RUNNER"));
});

test("text search is fooled by comments and strings, the code map is not", () => {
  assert.ok(textSearch(files, "ZCL_JOB").has("ZCL_COMMENT"));
  assert.deepEqual([...codeMap(map, "ZCL_JOB")].sort(), ["ZCL_DIRECT", "ZCL_QUOTED"]);
});

test("text search matches whole names only", () => {
  assert.ok(!textSearch(files, "ZCL_JO").size);
});

test("only calls that pick another object by name count as dynamic", () => {
  assert.deepEqual(
    map.dynamic.map((d) => [d.object, d.literal, d.startLine]).sort(),
    [["ZCL_QUOTED", "ZCL_JOB", 7], ["ZCL_RUNNER", null, 10]],
  );
});

test("class details are read from the definition", () => {
  assert.equal(map.classes.get("ZCL_DIRECT")!.superclass, "ZCL_JOB");
  assert.equal(map.classes.get("ZCL_DIRECT")!.abstract, true);
  assert.deepEqual(map.classes.get("ZCL_JOB")!.interfaces, ["ZIF_TASK"]);
});
