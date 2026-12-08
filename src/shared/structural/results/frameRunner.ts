import {
  IFixedEndForces,
  femMomentLoad,
  femPartialUniformLoad,
  femPointLoad,
  femUniformLoad,
  sumFixedEndForces,
  zeroFixedEndForces,
} from "../fem/fixedEndForces";
import { ILocalLoad, globalToLocalDisplacements } from "../diagrams/diagrams";
import { memberGeometry, nodeMap } from "../model/geometry";
import { ISModel } from "../model/types";
import { ICaseResults } from "./types";

/**
 * Clases del solver de pórticos de cada programa (frame2d y frame2d-seismic tienen
 * copias con la misma interfaz). Se inyectan para que el resultado gráfico salga del
 * mismo cálculo que muestra la pestaña Procedimiento.
 */
export interface IFrameSolverClasses {
  Vertices: new (options: { userHasDefinedDOF: boolean }) => { add(v: any): void; getData(): any };
  Edges: new (vertices: any) => { add(e: any): void; getData(): any };
  Frame2D: new (data: any) => any;
}

/** Factor por categoría de carga, por ejemplo { dead: 1.4, live: 1.7 }. */
export type ILoadFactors = Record<string, number>;

export interface IFrameRunnerExtras {
  /** Resortes y desplazamientos impuestos por id de nudo (no están en el modelo común). */
  springs?: Record<string, { x: number; y: number; z: number }>;
  prescribed?: Record<string, { x: number; y: number; z: number }>;
  /** FEM ingresados a mano, ya factorizados, por id de barra (sin carga conocida para el diagrama). */
  extraFEM?: Record<string, IFixedEndForces>;
}

export function femOfLoad(load: ILocalLoad, length: number): IFixedEndForces {
  switch (load.type) {
    case "point":
      return femPointLoad(load.value, load.a ?? 0, length);
    case "uniform":
      return femUniformLoad(load.value, length);
    case "partial":
      return femPartialUniformLoad(load.value, load.a ?? 0, load.b ?? length, length);
    case "moment":
      return femMomentLoad(load.value, load.a ?? 0, length);
  }
}

/** Cargas de cada barra multiplicadas por los factores de su categoría. */
export function factoredMemberLoads(model: ISModel, factors: ILoadFactors) {
  const out: Record<string, ILocalLoad[]> = {};
  for (const m of model.members) out[m.id] = [];
  for (const l of model.memberLoads) {
    const f = factors[l.category] ?? 0;
    if (f === 0 || !out[l.memberId]) continue;
    out[l.memberId].push({ type: l.type, value: l.value * f, a: l.a, b: l.b });
  }
  return out;
}

export function factoredNodeLoads(model: ISModel, factors: ILoadFactors) {
  const out: Record<string, { fx: number; fy: number; mz: number }> = {};
  for (const n of model.nodes) out[n.id] = { fx: 0, fy: 0, mz: 0 };
  for (const l of model.nodeLoads) {
    const f = factors[l.category] ?? 0;
    const t = out[l.nodeId];
    if (f === 0 || !t) continue;
    t.fx += l.fx * f;
    t.fy += l.fy * f;
    t.mz += l.mz * f;
  }
  return out;
}

export type FrameRunResult = { ok: true; results: ICaseResults } | { ok: false; message: string };

export function runFrameCase(
  solver: IFrameSolverClasses,
  model: ISModel,
  factors: ILoadFactors,
  extras: IFrameRunnerExtras = {},
): FrameRunResult {
  const nodes = nodeMap(model);
  const nodeLoads = factoredNodeLoads(model, factors);
  const memberLoads = factoredMemberLoads(model, factors);
  const zero = { x: 0, y: 0, z: 0 };

  try {
    const vertices = new solver.Vertices({ userHasDefinedDOF: false });
    for (const n of model.nodes) {
      const p = nodeLoads[n.id];
      vertices.add({
        id: n.name,
        coordinates: { x: n.x, y: n.y },
        forces: { x: p.fx, y: p.fy, z: p.mz },
        displacements: extras.prescribed?.[n.id] ?? zero,
        springs: extras.springs?.[n.id] ?? zero,
        isRestrained: { ...n.restraints },
        userDOF: zero,
      });
    }

    const geometry: Record<string, NonNullable<ReturnType<typeof memberGeometry>>> = {};
    const edges = new solver.Edges(vertices.getData());
    for (const m of model.members) {
      const g = memberGeometry(m, nodes);
      if (!g) return { ok: false, message: `La barra ${m.name} no tiene nudos válidos.` };
      geometry[m.id] = g;
      const fem = sumFixedEndForces([
        ...memberLoads[m.id].map((l) => femOfLoad(l, g.length)),
        extras.extraFEM?.[m.id] ?? zeroFixedEndForces,
      ]);
      edges.add({
        id: m.name,
        from: g.i.name,
        to: g.j.name,
        area: m.A,
        elasticity: m.E,
        inertia: m.I,
        fixedEndMoments: {
          i: { x: fem.femIX, y: fem.femIY, z: fem.femIZ },
          j: { x: fem.femJX, y: fem.femJY, z: fem.femJZ },
        },
      });
    }

    const frame = new solver.Frame2D(edges.getData());
    frame.generateLocals();
    frame.generateDataArray();
    frame.generateOrderOfDOF({ isRestrictedAbove: true });
    frame.generateDOFPointerInDataArray();
    frame.buildGlobal();
    frame.buildForces();
    frame.buildForcesFixedEndMoments();
    frame.buildDisplacements();
    frame.splitGlobal();
    const solved = frame.solveDisplacements();
    if (!solved.ok) return { ok: false, message: solved.message || "La estructura es inestable." };
    frame.solveForces();
    frame.joinGlobalForces();
    frame.joinGlobalDisplacements();
    frame.addDisplacementForEachEdge();
    const internal: Map<string, { solution: { u: any[]; internalForces: any[] } }> = frame.calculateInternalForces();

    const results: ICaseResults = { displacements: {}, reactions: {}, members: {} };
    // fuerza que las barras ejercen sobre cada nudo (para las reacciones)
    const onNode: Record<string, { fx: number; fy: number; mz: number }> = {};
    for (const n of model.nodes) onNode[n.id] = { fx: 0, fy: 0, mz: 0 };

    for (const m of model.members) {
      const sol = internal.get(m.name)?.solution;
      if (!sol) continue;
      const g = geometry[m.id];
      const endForces = sol.internalForces.map((r: any) => Number(Array.isArray(r) ? r[0] : r));
      const globalU = sol.u.map((r: any) => Number(Array.isArray(r) ? r[0] : r));
      results.members[m.id] = {
        length: g.length,
        cos: g.cos,
        sin: g.sin,
        endForces,
        loads: memberLoads[m.id],
        EI: m.E * m.I,
        localDisp: globalToLocalDisplacements(globalU, g.cos, g.sin),
      };
      results.displacements[g.i.id] = { ux: globalU[0], uy: globalU[1], rz: globalU[2] };
      results.displacements[g.j.id] = { ux: globalU[3], uy: globalU[4], rz: globalU[5] };

      // fuerzas de extremo en ejes globales (sobre la barra); la barra empuja al nudo
      // con la misma fuerza, y el nudo está en equilibrio con la carga y la reacción
      const [Ni, Vi, Mi, Nj, Vj, Mj] = endForces;
      const toGlobal = (N: number, V: number) => ({ x: g.cos * N - g.sin * V, y: g.sin * N + g.cos * V });
      const fi = toGlobal(Ni, Vi);
      const fj = toGlobal(Nj, Vj);
      onNode[g.i.id].fx += fi.x;
      onNode[g.i.id].fy += fi.y;
      onNode[g.i.id].mz += Mi;
      onNode[g.j.id].fx += fj.x;
      onNode[g.j.id].fy += fj.y;
      onNode[g.j.id].mz += Mj;
    }

    for (const n of model.nodes) {
      results.displacements[n.id] ??= { ux: 0, uy: 0, rz: 0 };
      const p = nodeLoads[n.id];
      const s = onNode[n.id];
      // Σ(fuerzas sobre las barras en el nudo) = carga aplicada + reacción
      results.reactions[n.id] = {
        fx: n.restraints.x ? s.fx - p.fx : 0,
        fy: n.restraints.y ? s.fy - p.fy : 0,
        mz: n.restraints.z ? s.mz - p.mz : 0,
        restrained: { ...n.restraints },
      };
    }
    return { ok: true, results };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}
