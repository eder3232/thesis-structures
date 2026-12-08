import { memberGeometry, nodeMap } from "../model/geometry";
import { ISModel } from "../model/types";

/**
 * Datos del método de rigidez en un formato común a armaduras y pórticos, para las
 * vistas interactivas del procedimiento. Se arma a partir de la salida del solver de
 * cada programa (la misma que muestra el procedimiento en KaTeX).
 */
export type Axis = "x" | "y" | "z";

export interface IDof {
  /** Posición en K (fila/columna), según el orden elegido (restringidos arriba o abajo). */
  index: number;
  /** Número de GDL que ve el estudiante. */
  user: number;
  nodeId: string;
  axis: Axis;
  restricted: boolean;
}

export interface IProcedureElement {
  memberId: string;
  name: string;
  E: number;
  A: number;
  I: number;
  length: number;
  cos: number;
  sin: number;
  kLocal: number[][];
  T: number[][];
  kGlobal: number[][];
  /** Índice en K de cada fila del elemento (i: x, y, [z]; j: x, y, [z]). */
  dofs: number[];
}

export interface IProcedureData {
  dofPerNode: 2 | 3;
  model: ISModel;
  /** GDL en el orden de las filas de K. */
  dofs: IDof[];
  elements: IProcedureElement[];
  /** K después de sumar cada elemento; history[0] es la matriz de ceros. */
  history: number[][][];
  K: number[][];
  restrictedFirst: boolean;
}

/** Matrices de un elemento: rigidez local, transformación y rigidez en ejes globales. */
export function elementMatrices(dofPerNode: 2 | 3, E: number, A: number, I: number, L: number, c: number, s: number) {
  if (dofPerNode === 2) {
    const k = (E * A) / L;
    const kLocal = [
      [k, -k],
      [-k, k],
    ];
    const T = [
      [c, s, 0, 0],
      [0, 0, c, s],
    ];
    return { kLocal, T, kGlobal: tripleProduct(T, kLocal) };
  }
  const a = (E * A) / L;
  const b = (12 * E * I) / L ** 3;
  const d = (6 * E * I) / L ** 2;
  const e = (4 * E * I) / L;
  const f = (2 * E * I) / L;
  const kLocal = [
    [a, 0, 0, -a, 0, 0],
    [0, b, d, 0, -b, d],
    [0, d, e, 0, -d, f],
    [-a, 0, 0, a, 0, 0],
    [0, -b, -d, 0, b, -d],
    [0, d, f, 0, -d, e],
  ];
  const T = [
    [c, s, 0, 0, 0, 0],
    [-s, c, 0, 0, 0, 0],
    [0, 0, 1, 0, 0, 0],
    [0, 0, 0, c, s, 0],
    [0, 0, 0, -s, c, 0],
    [0, 0, 0, 0, 0, 1],
  ];
  return { kLocal, T, kGlobal: tripleProduct(T, kLocal) };
}

/** Tᵀ · k · T */
export function tripleProduct(T: number[][], k: number[][]) {
  const n = T[0].length;
  const m = T.length;
  const out = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let p = 0; p < m; p++) {
        if (T[p][i] === 0) continue;
        for (let q = 0; q < m; q++) sum += T[p][i] * k[p][q] * T[q][j];
      }
      out[i][j] = sum;
    }
  return out;
}

interface ISolverDof {
  internal: number;
  user: number;
}

export interface ISolverOutput {
  /** Nudos del solver por nombre, con sus GDL por eje del solver. */
  vertices: Map<string, { DOF: Record<string, ISolverDof> }>;
  /** Barras del solver por nombre, con su tabla de GDL. */
  edges: Map<string, { DOF: { table: ISolverDof[] } }>;
  orderDOF: { dof_user: number; dof_internal: number; isRestricted: boolean }[];
  history: { label: string; value: number[][] }[];
  K: number[][];
  restrictedFirst: boolean;
  /** Ejes del solver en el orden x, y, [z] del modelo común (armaduras usan x, z). */
  solverAxes: string[];
}

export function buildProcedureData(model: ISModel, out: ISolverOutput): IProcedureData | null {
  if (out.orderDOF.length === 0 || out.K.length === 0) return null;
  const genericAxes: Axis[] = model.dofPerNode === 3 ? ["x", "y", "z"] : ["x", "y"];
  const indexOfInternal = new Map(out.orderDOF.map((d, i) => [d.dof_internal, i]));
  const nodeByName = new Map(model.nodes.map((n) => [n.name, n]));

  const dofs: IDof[] = out.orderDOF.map((d, index) => ({
    index,
    user: d.dof_user,
    nodeId: "",
    axis: "x",
    restricted: d.isRestricted,
  }));
  for (const [name, v] of Array.from(out.vertices.entries())) {
    const node = nodeByName.get(name);
    if (!node) continue;
    out.solverAxes.forEach((solverAxis, k) => {
      const index = indexOfInternal.get(v.DOF[solverAxis]?.internal);
      if (index === undefined) return;
      dofs[index].nodeId = node.id;
      dofs[index].axis = genericAxes[k];
    });
  }

  const nodes = nodeMap(model);
  const elements: IProcedureElement[] = [];
  // el orden de ensamblaje es el de la historia del solver
  const order = out.history.slice(1).map((h) => h.label);
  for (const name of order) {
    const member = model.members.find((m) => m.name === name);
    const edge = out.edges.get(name);
    const g = member && memberGeometry(member, nodes);
    if (!member || !edge || !g) continue;
    const { kLocal, T, kGlobal } = elementMatrices(model.dofPerNode, member.E, member.A, member.I, g.length, g.cos, g.sin);
    elements.push({
      memberId: member.id,
      name,
      E: member.E,
      A: member.A,
      I: member.I,
      length: g.length,
      cos: g.cos,
      sin: g.sin,
      kLocal,
      T,
      kGlobal,
      dofs: edge.DOF.table.map((d) => indexOfInternal.get(d.internal) ?? -1),
    });
  }

  return {
    dofPerNode: model.dofPerNode,
    model,
    dofs,
    elements,
    history: out.history.map((h) => h.value),
    K: out.K,
    restrictedFirst: out.restrictedFirst,
  };
}

/** Contribución de cada elemento a una celda de K. */
export function cellContributions(data: IProcedureData, row: number, col: number) {
  const parts: { element: IProcedureElement; value: number; local: [number, number] }[] = [];
  for (const e of data.elements) {
    const i = e.dofs.indexOf(row);
    const j = e.dofs.indexOf(col);
    if (i >= 0 && j >= 0) parts.push({ element: e, value: e.kGlobal[i][j], local: [i, j] });
  }
  return parts;
}

const PALETTE = ["#2563eb", "#db2777", "#16a34a", "#ea580c", "#7c3aed", "#0891b2", "#ca8a04", "#dc2626"];
export const elementColor = (k: number) => PALETTE[k % PALETTE.length];
