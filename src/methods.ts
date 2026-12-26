import type { SourceFile } from "./corpus.ts";
import type { CodeMap } from "./map.ts";

/** Every production object whose file mentions the name, including comments and strings. */
export function textSearch(files: SourceFile[], target: string): Set<string> {
  const word = new RegExp(`(?<![\\w/])${escape(target)}(?![\\w/])`, "i");
  return new Set(files.filter((f) => f.object !== target && word.test(f.text)).map((f) => f.object));
}

/** Objects that name the target in code, plus dynamic calls whose class name is a quoted literal. */
export function codeMap(map: CodeMap, target: string): Set<string> {
  const found = new Set(map.direct.get(target));
  for (const site of map.dynamic) if (site.literal === target) found.add(site.object);
  found.delete(target);
  return found;
}

/** The cautious option: the code map plus every dynamic call that it could not resolve. */
export function flagEverything(map: CodeMap, target: string): Set<string> {
  const found = codeMap(map, target);
  for (const site of map.dynamic) if (site.literal === null) found.add(site.object);
  found.delete(target);
  return found;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
