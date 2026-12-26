// Downloads the two ABAP projects at the exact commits the results were measured on.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./corpus.ts";

const corpora: Record<string, { url: string; commit: string }> = JSON.parse(
  readFileSync(join(ROOT, "corpora.json"), "utf8"),
);
for (const [name, { url, commit }] of Object.entries(corpora)) {
  const dir = join(ROOT, "corpora", name);
  const git = (...args: string[]) => execFileSync("git", ["-C", dir, ...args], { stdio: "inherit" });
  if (!existsSync(join(dir, ".git"))) {
    mkdirSync(dir, { recursive: true });
    git("init", "-q");
    git("remote", "add", "origin", url);
  }
  git("fetch", "-q", "--depth", "1", "origin", commit);
  git("-c", "advice.detachedHead=false", "checkout", "-q", commit);
  console.log(`${name} at ${commit.slice(0, 10)}`);
}
