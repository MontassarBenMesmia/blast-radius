import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export interface SourceFile {
  /** Path inside the corpus, with forward slashes. */
  path: string;
  /** Upper-case object name, taken from the abapGit file name. */
  object: string;
  text: string;
  lines: string[];
}

export function sourceFile(path: string, text: string): SourceFile {
  const object = basename(path).split(".")[0].replaceAll("#", "/").toUpperCase();
  return { path, object, text, lines: text.split(/\r?\n/) };
}

/** Production ABAP only: unit test includes are left out. */
export function loadCorpus(name: string): SourceFile[] {
  if (!/^[a-z0-9]+$/.test(name)) throw new Error(`Bad corpus name: ${name}`);
  const root = join(ROOT, "corpora", name);
  if (!existsSync(root)) throw new Error(`Corpus ${name} is missing. Run: npm run fetch`);
  return readdirSync(join(root, "src"), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".abap") && !f.includes(".testclasses."))
    .map((f) => join(root, "src", f))
    .sort()
    .map((f) => sourceFile(relative(root, f).replaceAll("\\", "/"), readFileSync(f, "utf8")));
}

/** The project's own abapGit settings file. It can hold class names that the code reads at runtime. */
export function loadSettings(name: string): SourceFile {
  return sourceFile(".abapgit.xml", readFileSync(join(ROOT, "corpora", name, ".abapgit.xml"), "utf8"));
}
