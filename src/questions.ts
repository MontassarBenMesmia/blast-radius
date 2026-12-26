import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./corpus.ts";

export interface Place { object: string; line: number }

export interface Question {
  id: string;
  corpus: string;
  target: string;
  /** Set when the class does not exist yet and the question is who would pick it up. */
  newClass?: string;
  /** Places that create or call the target through a name chosen at runtime. */
  links: Place[];
  /** Places where the name comes from outside the code, so the right answer is "can't tell". */
  cannotTell: Place[];
  why: string;
}

export function loadQuestions(): Question[] {
  return JSON.parse(readFileSync(join(ROOT, "eval", "questions.json"), "utf8"));
}
