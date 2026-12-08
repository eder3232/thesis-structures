import { memberGeometry, nodeMap, pointToSegment } from "../model/geometry";
import { ISMemberLoad, ISModel, ModelAction } from "../model/types";

export interface IPoint {
  x: number;
  y: number;
}

export type SnapKind = "node" | "member" | "midpoint" | "angle" | "grid" | "free";

export interface ISnap {
  point: IPoint;
  kind: SnapKind;
  nodeId?: string;
  /** Barra sobre la que cae el punto (se partirá al crear el nudo). */
  memberId?: string;
  /** Posición relativa sobre esa barra (0..1). */
  t?: number;
}

export interface ISnapOptions {
  /** Tolerancia en unidades del modelo (normalmente 22 px convertidos). */
  tolerance: number;
  gridStep: number;
  /** Punto de partida de la barra que se dibuja (activa el ajuste a 0°, 45°, 90°…). */
  from?: IPoint;
  grid?: boolean;
  /** Nudos que no deben atraer (el que se está arrastrando). */
  ignoreNodeId?: string;
}

const ANGLE_TOLERANCE = (6 * Math.PI) / 180;

const roundTo = (v: number, step: number) => Math.round(v / step) * step;

/**
 * Ajuste automático del puntero, en orden de prioridad: un nudo existente, el punto
 * medio de una barra, un punto sobre una barra, la dirección 0/45/90° desde el inicio
 * de la barra que se dibuja y, por último, la cuadrícula.
 */
export function snapPoint(model: ISModel, raw: IPoint, options: ISnapOptions): ISnap {
  const { tolerance, gridStep, from, grid = true, ignoreNodeId } = options;

  let bestNode: { id: string; d: number; x: number; y: number } | null = null;
  for (const n of model.nodes) {
    if (n.id === ignoreNodeId) continue;
    const d = Math.hypot(n.x - raw.x, n.y - raw.y);
    if (d <= tolerance && (!bestNode || d < bestNode.d)) bestNode = { id: n.id, d, x: n.x, y: n.y };
  }
  if (bestNode) return { point: { x: bestNode.x, y: bestNode.y }, kind: "node", nodeId: bestNode.id };

  const nodes = nodeMap(model);
  let bestMember: { id: string; d: number; t: number } | null = null;
  for (const m of model.members) {
    if (ignoreNodeId && (m.from === ignoreNodeId || m.to === ignoreNodeId)) continue;
    const g = memberGeometry(m, nodes);
    if (!g) continue;
    const hit = pointToSegment(raw, g.i, g.j);
    if (hit.distance <= tolerance * 0.7 && hit.t > 0 && hit.t < 1 && (!bestMember || hit.distance < bestMember.d)) {
      bestMember = { id: m.id, d: hit.distance, t: hit.t };
    }
  }
  if (bestMember) {
    const m = model.members.find((mm) => mm.id === bestMember!.id)!;
    const g = memberGeometry(m, nodes)!;
    const at = (t: number) => ({ x: g.i.x + (g.j.x - g.i.x) * t, y: g.i.y + (g.j.y - g.i.y) * t });
    const mid = at(0.5);
    if (Math.hypot(mid.x - raw.x, mid.y - raw.y) <= tolerance) {
      return { point: mid, kind: "midpoint", memberId: m.id, t: 0.5 };
    }
    // a lo largo de la barra, la distancia desde i se redondea a la cuadrícula
    const s = roundTo(bestMember.t * g.length, gridStep);
    const t = Math.min(Math.max(s / g.length, 1e-6), 1 - 1e-6);
    return { point: at(t), kind: "member", memberId: m.id, t };
  }

  if (from) {
    const dx = raw.x - from.x;
    const dy = raw.y - from.y;
    const length = Math.hypot(dx, dy);
    if (length > 0) {
      const angle = Math.atan2(dy, dx);
      const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
      if (Math.abs(angle - snapped) <= ANGLE_TOLERANCE) {
        const L = grid ? Math.max(roundTo(length, gridStep), gridStep) : length;
        return {
          point: { x: from.x + L * Math.cos(snapped), y: from.y + L * Math.sin(snapped) },
          kind: "angle",
        };
      }
    }
  }

  if (grid) return { point: { x: roundTo(raw.x, gridStep), y: roundTo(raw.y, gridStep) }, kind: "grid" };
  return { point: raw, kind: "free" };
}

/** Limpia el ruido de coma flotante (0.30000000000000004 → 0.3). */
export const clean = (v: number) => Number(v.toPrecision(12));

/**
 * Acciones para partir una barra en un punto: se crea el nudo, dos barras con las
 * mismas propiedades y sus cargas repartidas, y se borra la barra original.
 */
export function splitMemberActions(
  model: ISModel,
  memberId: string,
  t: number,
  ids: { node: string; first: string; second: string },
): ModelAction[] | null {
  const nodes = nodeMap(model);
  const m = model.members.find((mm) => mm.id === memberId);
  const g = m && memberGeometry(m, nodes);
  if (!m || !g || !(t > 0 && t < 1)) return null;
  const x = clean(g.i.x + (g.j.x - g.i.x) * t);
  const y = clean(g.i.y + (g.j.y - g.i.y) * t);
  const cut = g.length * t;

  const actions: ModelAction[] = [
    { type: "addNode", x, y, id: ids.node },
    { type: "addMember", from: m.from, to: ids.node, id: ids.first },
    { type: "addMember", from: ids.node, to: m.to, id: ids.second },
    { type: "updateMember", id: ids.first, E: m.E, A: m.A, I: m.I },
    { type: "updateMember", id: ids.second, E: m.E, A: m.A, I: m.I },
  ];

  const byCategory = new Map<string, LoadPart[]>();
  for (const { memberId: owner, category, ...load } of model.memberLoads) {
    if (owner !== memberId) continue;
    byCategory.set(category, [...(byCategory.get(category) ?? []), load]);
  }
  for (const [category, loads] of Array.from(byCategory.entries())) {
    const { first, second } = splitLoads(loads, cut, g.length);
    actions.push({ type: "setMemberLoads", id: ids.first, category, loads: first });
    actions.push({ type: "setMemberLoads", id: ids.second, category, loads: second });
  }
  actions.push({ type: "deleteMember", id: memberId });
  return actions;
}

type LoadPart = Omit<ISMemberLoad, "memberId" | "category">;

/** Reparte las cargas de una barra entre los dos tramos que quedan al cortarla en `cut`. */
export function splitLoads(loads: LoadPart[], cut: number, length: number) {
  const first: LoadPart[] = [];
  const second: LoadPart[] = [];
  for (const l of loads) {
    if (l.type === "uniform") {
      first.push({ type: "uniform", value: l.value });
      second.push({ type: "uniform", value: l.value });
    } else if (l.type === "partial") {
      const a = l.a ?? 0;
      const b = l.b ?? length;
      if (a < cut) first.push({ type: "partial", value: l.value, a: clean(a), b: clean(Math.min(b, cut)) });
      if (b > cut) second.push({ type: "partial", value: l.value, a: clean(Math.max(a - cut, 0)), b: clean(b - cut) });
    } else {
      const a = l.a ?? 0;
      // una carga justo en el corte queda al final del primer tramo
      if (a <= cut) first.push({ ...l, a: clean(a) });
      else second.push({ ...l, a: clean(a - cut) });
    }
  }
  return { first, second };
}
