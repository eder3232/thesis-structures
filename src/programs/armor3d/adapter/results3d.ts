import { atom } from "jotai";

import { atomGetResults } from "../store/results";

type V3 = [number, number, number];
const AXES = ["x", "y", "z"] as const;

export interface ITruss3DNode {
  name: string;
  position: V3;
  displacement: V3;
  load: V3;
  restrained: [boolean, boolean, boolean];
  reaction: V3;
}

export interface ITruss3DBar {
  name: string;
  i: V3;
  j: V3;
  /** Axial: positivo en tracción. */
  N: number;
  /** Desplazamientos de los extremos (para la deformada). */
  ui: V3;
  uj: V3;
}

export interface ITruss3DResults {
  ok: boolean;
  message?: string;
  nodes: ITruss3DNode[];
  bars: ITruss3DBar[];
  maxDisplacement: number;
  maxAxial: number;
  size: number;
}

const empty = (message: string): ITruss3DResults => ({
  ok: false,
  message,
  nodes: [],
  bars: [],
  maxDisplacement: 0,
  maxAxial: 0,
  size: 1,
});

/**
 * Resultados de la armadura 3D para el visor: desplazamientos y reacciones por nudo y
 * axial por barra, leídos de la solución del procedimiento (los vectores resueltos
 * siguen el orden de GDL de K, primero o después los restringidos).
 */
export const atomTruss3DResults = atom<ITruss3DResults>((get) => {
  const response = get(atomGetResults);
  if (response.status !== "ok") return empty(response.errors[0]?.message ?? "Corrige los datos para ver los resultados.");
  const { orderDOF, u, f } = response.results;
  if (!u.solved?.length && orderDOF.some((d) => !d.isRestricted)) return empty("No hay solución.");

  const disp = new Map<number, number>();
  const reaction = new Map<number, number>();
  let free = 0;
  let fixed = 0;
  for (const d of orderDOF) {
    if (d.isRestricted) {
      disp.set(d.dof_internal, Number(u.restricted[fixed]?.[0] ?? 0));
      reaction.set(d.dof_internal, Number(f.solved?.[fixed]?.[0] ?? 0));
      fixed++;
    } else {
      disp.set(d.dof_internal, Number(u.solved[free]?.[0] ?? 0));
      free++;
    }
  }

  const nodes: ITruss3DNode[] = Array.from(response.data.vertices.values()).map((v) => ({
    name: v.id,
    position: [v.coordinates.x, v.coordinates.y, v.coordinates.z],
    displacement: AXES.map((a) => disp.get(v.DOF[a].internal) ?? 0) as V3,
    load: AXES.map((a) => v.forces[a]) as V3,
    restrained: AXES.map((a) => v.isRestrained[a]) as [boolean, boolean, boolean],
    reaction: AXES.map((a) => (v.isRestrained[a] ? reaction.get(v.DOF[a].internal) ?? 0 : 0)) as V3,
  }));

  const bars: ITruss3DBar[] = Array.from(response.data.edges.values()).map((e) => {
    const [ix, iy, iz, jx, jy, jz] = e.DOF.table.map((d) => disp.get(d.internal) ?? 0);
    const N = e.ea_l * (e.cx * (jx - ix) + e.cy * (jy - iy) + e.cz * (jz - iz));
    return {
      name: e.id,
      i: [e.coordinates.i.x, e.coordinates.i.y, e.coordinates.i.z],
      j: [e.coordinates.j.x, e.coordinates.j.y, e.coordinates.j.z],
      N,
      ui: [ix, iy, iz],
      uj: [jx, jy, jz],
    };
  });

  const ps = nodes.map((n) => n.position);
  const span = (k: number) => Math.max(...ps.map((p) => p[k])) - Math.min(...ps.map((p) => p[k]));
  return {
    ok: true,
    nodes,
    bars,
    maxDisplacement: Math.max(0, ...nodes.map((n) => Math.hypot(...n.displacement))),
    maxAxial: Math.max(0, ...bars.map((b) => Math.abs(b.N))),
    size: Math.max(span(0), span(1), span(2), 1),
  };
});
