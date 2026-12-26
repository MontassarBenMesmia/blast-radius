import type { CodeMap, DynamicSite } from "./map.ts";

export interface Claim { object: string; line: number; reason: string }
export interface Answer { links: Claim[]; cannotTell: Claim[] }
export interface Checked extends Answer { rejected: (Claim & { problem: string })[] }

/** The model's citations are not trusted: each must land on a dynamic call that could hold the target. */
export function gate(map: CodeMap, target: string, answer: Answer): Checked {
  const out: Checked = { links: [], cannotTell: [], rejected: [] };
  for (const kind of ["links", "cannotTell"] as const) {
    for (const claim of answer[kind]) {
      const site = map.dynamic.find(
        (d) => names(claim.object, d) && d.startLine <= claim.line && claim.line <= d.endLine,
      );
      if (!site) out.rejected.push({ ...claim, problem: "no dynamic call at that line" });
      else if (site.literal && site.literal !== target) out.rejected.push({ ...claim, problem: `that line names ${site.literal}` });
      else out[kind].push({ ...claim, object: site.object });
    }
  }
  return out;
}

/** Models often add detail, such as "ZCL_A (src/zcl_a.clas.abap)", or give only the path. */
function names(cited: string, site: DynamicSite): boolean {
  return cited.toUpperCase().split(/[\s(),]+/)[0] === site.object || cited.includes(site.file);
}
