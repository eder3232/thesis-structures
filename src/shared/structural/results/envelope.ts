import { DiagramKind, breakpoints, internalForcesAt } from "../diagrams/diagrams";
import type { ICurvePoint } from "./layers";
import type { ISResults } from "./types";

/**
 * Envolvente de un diagrama: en cada sección de cada barra, el máximo y el mínimo
 * entre todos los casos o combinaciones. Se evalúa a ambos lados de las cargas
 * concentradas para conservar los saltos.
 */
export function envelopeCurves(results: ISResults, kind: DiagramKind, divisions = 48) {
  const max: Record<string, ICurvePoint[]> = {};
  const min: Record<string, ICurvePoint[]> = {};
  const cases = results.cases.map((c) => results.byCase[c.id]).filter(Boolean);
  if (cases.length === 0) return { max, min };

  for (const memberId of Object.keys(cases[0].members)) {
    const inputs = cases
      .map((c) => c.members[memberId])
      .filter(Boolean)
      .map((r) => ({ length: r.length, endForces: r.endForces, loads: r.loads }));
    if (inputs.length === 0) continue;
    const L = inputs[0].length;
    const stations = new Set<number>();
    for (let k = 0; k <= divisions; k++) stations.add((L * k) / divisions);
    const jumps = new Set<number>();
    for (const input of inputs) {
      for (const p of breakpoints(input)) stations.add(p);
      for (const l of input.loads) {
        if (l.type === "point" || l.type === "moment") jumps.add(Math.max(0, Math.min(L, l.a ?? 0)));
      }
    }
    const xs = Array.from(stations).sort((a, b) => a - b);
    const maxPts: ICurvePoint[] = [];
    const minPts: ICurvePoint[] = [];
    for (const x of xs) {
      const sides: ("left" | "right")[] = jumps.has(x) && x > 0 && x < L ? ["left", "right"] : ["right"];
      for (const side of sides) {
        const values = inputs.map((input) => internalForcesAt(input, x, side)[kind]);
        maxPts.push({ x, value: Math.max(...values) });
        minPts.push({ x, value: Math.min(...values) });
      }
    }
    max[memberId] = maxPts;
    min[memberId] = minPts;
  }
  return { max, min };
}
