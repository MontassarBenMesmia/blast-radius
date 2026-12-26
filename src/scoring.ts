import type { Checked } from "./gate.ts";
import type { Question } from "./questions.ts";

export interface Score {
  /** Hidden links that exist, found and missed. */
  found: number;
  missed: number;
  /** Objects reported as dependent that are not. */
  invented: number;
}

/** Scores the whole list of dependents a method reports. Direct users come from the parser. */
export function score(q: Question, direct: Set<string>, reported: Set<string>): Score {
  const hidden = new Set(q.links.map((l) => l.object));
  const found = [...hidden].filter((o) => reported.has(o)).length;
  const invented = [...reported].filter((o) => !hidden.has(o) && !direct.has(o)).length;
  return { found, missed: hidden.size - found, invented };
}

/** "Can't tell" answers that match the key, and the objects flagged without need. */
export function cannotTell(q: Question, checked: Checked): { right: number; extra: string[] } {
  const expected = new Set(q.cannotTell.map((p) => p.object));
  const flagged = new Set(checked.cannotTell.map((c) => c.object));
  return {
    right: [...expected].filter((o) => flagged.has(o)).length,
    extra: [...flagged].filter((o) => !expected.has(o)),
  };
}
