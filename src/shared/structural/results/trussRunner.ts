import { memberGeometry, nodeMap } from "../model/geometry";
import { ISModel } from "../model/types";
import { factoredNodeLoads, ILoadFactors } from "./frameRunner";
import { ICaseResults } from "./types";

/** Clases del solver de armaduras 2D (ejes x, z con z vertical). */
export interface ITrussSolverClasses {
  Vertices: new (options: { userHasDefinedDOF: boolean }) => { add(v: any): void; getData(): any };
  Edges: new (vertices: any) => { add(e: any): void; getData(): any };
  Armor2D: new (data: any) => any;
}

export type TrussRunResult = { ok: true; results: ICaseResults } | { ok: false; message: string };

const num = (r: unknown) => Number(Array.isArray(r) ? r[0] : r);

/**
 * Resuelve una armadura con el mismo solver que muestra el procedimiento y la traduce
 * al formato común: N en cada barra (+ tracción), desplazamientos y reacciones.
 */
export function runTrussCase(
  solver: ITrussSolverClasses,
  model: ISModel,
  factors: ILoadFactors,
  extras: {
    springs?: Record<string, { x: number; y: number }>;
    prescribed?: Record<string, { x: number; y: number }>;
  } = {},
): TrussRunResult {
  const nodes = nodeMap(model);
  const loads = factoredNodeLoads(model, factors);
  try {
    const vertices = new solver.Vertices({ userHasDefinedDOF: false });
    for (const n of model.nodes) {
      const s = extras.springs?.[n.id] ?? { x: 0, y: 0 };
      const d = extras.prescribed?.[n.id] ?? { x: 0, y: 0 };
      vertices.add({
        id: n.name,
        coordinates: { x: n.x, z: n.y },
        forces: { x: loads[n.id].fx, z: loads[n.id].fy },
        displacements: { x: d.x, z: d.y },
        isRestricted: { x: n.restraints.x, z: n.restraints.y },
        userDOF: { x: 0, z: 0 },
        springs: { x: s.x, z: s.y },
      });
    }
    const edges = new solver.Edges(vertices.getData());
    const geometry = new Map<string, NonNullable<ReturnType<typeof memberGeometry>>>();
    for (const m of model.members) {
      const g = memberGeometry(m, nodes);
      if (!g) return { ok: false, message: `La barra ${m.name} no tiene nudos válidos.` };
      geometry.set(m.id, g);
      edges.add({ id: m.name, from: g.i.name, to: g.j.name, area: m.A, elasticity: m.E });
    }

    const truss = new solver.Armor2D(edges.getData());
    truss.generateLocals();
    truss.generateDataArray();
    truss.generateOrderOfDOF({ isRestrictedAbove: true });
    truss.generateDOFPointerInDataArray();
    truss.buildGlobal();
    truss.buildForces();
    truss.buildDisplacements();
    truss.splitGlobal();
    const solved = truss.solveDisplacements();
    if (!solved.ok) return { ok: false, message: solved.message || "La armadura es inestable." };
    truss.solveForces();
    truss.joinGlobalForces();
    truss.joinGlobalDisplacements();
    truss.addDisplacementForEachEdge();
    const internal: Map<string, { internalForce: number; solution: { u: unknown[] } }> = truss.calculateInternalForces();

    const results: ICaseResults = { displacements: {}, reactions: {}, members: {} };
    const onNode: Record<string, { fx: number; fy: number }> = {};
    for (const n of model.nodes) onNode[n.id] = { fx: 0, fy: 0 };

    for (const m of model.members) {
      const r = internal.get(m.name);
      const g = geometry.get(m.id)!;
      if (!r) continue;
      const N = Number(r.internalForce);
      const [uxi, uyi, uxj, uyj] = r.solution.u.map(num);
      results.displacements[g.i.id] = { ux: uxi, uy: uyi, rz: 0 };
      results.displacements[g.j.id] = { ux: uxj, uy: uyj, rz: 0 };
      results.members[m.id] = {
        length: g.length,
        cos: g.cos,
        sin: g.sin,
        // fuerzas sobre la barra en ejes locales: en i tira hacia −x si hay tracción
        endForces: [-N, 0, 0, N, 0, 0],
        loads: [],
        EI: 0,
        localDisp: [
          g.cos * uxi + g.sin * uyi,
          -g.sin * uxi + g.cos * uyi,
          0,
          g.cos * uxj + g.sin * uyj,
          -g.sin * uxj + g.cos * uyj,
          0,
        ],
      };
      onNode[g.i.id].fx += -N * g.cos;
      onNode[g.i.id].fy += -N * g.sin;
      onNode[g.j.id].fx += N * g.cos;
      onNode[g.j.id].fy += N * g.sin;
    }
    for (const n of model.nodes) {
      results.displacements[n.id] ??= { ux: 0, uy: 0, rz: 0 };
      const p = loads[n.id];
      results.reactions[n.id] = {
        fx: n.restraints.x ? onNode[n.id].fx - p.fx : 0,
        fy: n.restraints.y ? onNode[n.id].fy - p.fy : 0,
        mz: 0,
        restrained: { x: n.restraints.x, y: n.restraints.y, z: false },
      };
    }
    return { ok: true, results };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}
