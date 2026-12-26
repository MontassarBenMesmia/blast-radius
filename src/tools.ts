import type { SourceFile } from "./corpus.ts";
import type { CodeMap } from "./map.ts";
import { codeMap } from "./methods.ts";

const MAX_LINES = 160;
const MAX_HITS = 60;

/** Read-only questions the agent may ask. Input is only ever compared with loaded text. */
export class Tools {
  private files: SourceFile[];
  private map: CodeMap;

  constructor(files: SourceFile[], map: CodeMap) {
    this.files = files;
    this.map = map;
  }

  dynamicCalls(): string {
    return this.map.dynamic
      .map((d) => `${d.object} ${d.file}:${d.startLine} ${d.literal ? "[quoted name] " : ""}${d.code.slice(0, 140)}`)
      .join("\n");
  }

  directUsers(name: string): string {
    return [...codeMap(this.map, name.toUpperCase())].sort().join("\n") || "none";
  }

  classInfo(name: string): string {
    const upper = name.toUpperCase();
    const all = [...this.map.classes.values()];
    const info = this.map.classes.get(upper);
    const list = (names: string[]) => names.sort().join(", ") || "none";
    return [
      info
        ? `${upper} in ${info.file}: ${info.abstract ? "abstract, " : ""}inherits ${info.superclass ?? "nothing"}, implements ${list([...info.interfaces])}`
        : `${upper} is not a class in this code base`,
      `direct subclasses: ${list(all.filter((c) => c.superclass === upper).map((c) => c.name))}`,
      `direct implementers: ${list(all.filter((c) => c.interfaces.includes(upper)).map((c) => c.name))}`,
    ].join("\n");
  }

  findText(text: string): string {
    const needle = text.trim().toLowerCase();
    if (needle.length < 3) return "Give at least 3 characters.";
    const hits: string[] = [];
    for (const f of this.files) {
      for (const [i, line] of f.lines.entries()) {
        if (!line.toLowerCase().includes(needle)) continue;
        if (hits.length === MAX_HITS) return `${hits.join("\n")}\nMore hits exist. Use a longer text.`;
        hits.push(`${f.path}:${i + 1}: ${line.trim().slice(0, 160)}`);
      }
    }
    return hits.join("\n") || "no hits";
  }

  readCode(path: string, from: number, to: number): string {
    const file = this.files.find((f) => f.path === path);
    if (!file) return `No file ${path}. Use a path returned by another tool.`;
    const start = Math.max(1, from);
    const end = Math.min(file.lines.length, to, start + MAX_LINES - 1);
    return file.lines.slice(start - 1, end).map((l, i) => `${start + i}: ${l}`).join("\n") || "no lines in that range";
  }
}
