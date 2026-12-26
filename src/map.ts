import * as abaplint from "@abaplint/core";
import type { SourceFile } from "./corpus.ts";

const { Statements, Expressions } = abaplint;

/** A statement that picks what to create or call by a name held in data. */
export interface DynamicSite {
  object: string;
  file: string;
  startLine: number;
  endLine: number;
  /** Upper-case class or function name when it is written as a literal, else null. */
  literal: string | null;
  code: string;
}

export interface ClassInfo {
  name: string;
  file: string;
  superclass: string | null;
  interfaces: string[];
  abstract: boolean;
}

export interface CodeMap {
  /** target object -> objects whose code names it as an identifier */
  direct: Map<string, Set<string>>;
  dynamic: DynamicSite[];
  classes: Map<string, ClassInfo>;
}

const DYNAMIC_STATEMENTS = [
  Statements.CreateObject, Statements.Call, Statements.CallFunction,
  Statements.Perform, Statements.Submit, Statements.Assign,
];

export function buildMap(files: SourceFile[]): CodeMap {
  const objects = new Set(files.map((f) => f.object));
  const registry = new abaplint.Registry();
  const byName = new Map(files.map((f) => [f.path, f]));
  for (const f of files) registry.addFile(new abaplint.MemoryFile(f.path, f.text));
  registry.parse();

  const map: CodeMap = { direct: new Map(), dynamic: [], classes: new Map() };
  for (const obj of registry.getObjects()) {
    if (!(obj instanceof abaplint.ABAPObject)) continue;
    for (const parsed of obj.getABAPFiles()) {
      const file = byName.get(parsed.getFilename())!;
      for (const def of parsed.getInfo().listClassDefinitions()) {
        if (def.isLocal) continue;
        map.classes.set(def.name.toUpperCase(), {
          name: def.name.toUpperCase(),
          file: file.path,
          superclass: def.superClassName?.toUpperCase() ?? null,
          interfaces: def.interfaces.map((i) => i.name.toUpperCase()),
          abstract: def.isAbstract,
        });
      }
      for (const statement of parsed.getStatements()) {
        if (statement.get() instanceof abaplint.MacroCall) continue;
        addDirect(map, objects, file, statement);
        addDynamic(map, file, statement);
      }
    }
  }
  return map;
}

type Statement = ReturnType<abaplint.ABAPFile["getStatements"]>[number];

/** Comments are separate statements and quoted names are string tokens, so neither counts. */
function addDirect(map: CodeMap, objects: Set<string>, file: SourceFile, statement: Statement) {
  if (statement.get().constructor.name === "Comment") return;
  for (const token of statement.getTokens()) {
    const name = token.getStr().toUpperCase();
    if (name === file.object || !objects.has(name)) continue;
    if (!map.direct.has(name)) map.direct.set(name, new Set());
    map.direct.get(name)!.add(file.object);
  }
}

function addDynamic(map: CodeMap, file: SourceFile, statement: Statement) {
  if (!DYNAMIC_STATEMENTS.some((s) => statement.get() instanceof s)) return;
  const text = statement.concatTokens();
  let name: string | undefined;
  if (statement.get() instanceof Statements.CallFunction) {
    name = statement.findFirstExpression(Expressions.FunctionName)?.concatTokens();
    if (name?.startsWith("'")) return; // CALL FUNCTION 'X' is the ordinary, fixed form
  } else {
    // Only a dynamic class or program matters here, not ref->(method).
    name = statement.findAllExpressions(Expressions.Dynamic)
      .map((n) => n.concatTokens())
      .find((n) => !text.includes(`->${n}`) && !text.includes(`=>${n}`));
    name = name?.replace(/^\(\s*|\s*\)$/g, "");
  }
  if (!name) return;
  // ASSIGN (name) TO <x> reads a variable; only ASSIGN (class)=>... reaches another object.
  if (statement.get() instanceof Statements.Assign && !text.includes(`(${name})=>`)) return;
  map.dynamic.push({
    object: file.object,
    file: file.path,
    startLine: statement.getStart().getRow(),
    endLine: statement.getEnd().getRow(),
    literal: /^['`]/.test(name) ? name.slice(1, -1).toUpperCase() : null,
    code: text,
  });
}
