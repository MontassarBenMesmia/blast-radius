import type { SourceFile } from "./corpus.ts";
import type { CodeMap } from "./map.ts";

/** Parsing takes seconds, so it runs once and each agent run reads the saved result. */
export function saveIndex(files: SourceFile[], map: CodeMap): string {
  return JSON.stringify({
    files: files.map(({ path, object, text }) => ({ path, object, text })),
    direct: [...map.direct].map(([k, v]) => [k, [...v]]),
    dynamic: map.dynamic,
    classes: [...map.classes],
  });
}

export function loadIndex(json: string): { files: SourceFile[]; map: CodeMap } {
  const raw = JSON.parse(json);
  return {
    files: raw.files.map((f: SourceFile) => ({ ...f, lines: f.text.split(/\r?\n/) })),
    map: {
      direct: new Map(raw.direct.map(([k, v]: [string, string[]]) => [k, new Set(v)])),
      dynamic: raw.dynamic,
      classes: new Map(raw.classes),
    },
  };
}
