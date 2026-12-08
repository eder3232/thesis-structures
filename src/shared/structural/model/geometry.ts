import { ISMember, ISModel, ISNode } from "./types";

export interface IBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function modelBounds(nodes: { x: number; y: number }[]): IBounds {
  const finite = nodes.filter((n) => Number.isFinite(n.x) && Number.isFinite(n.y));
  if (finite.length === 0) return { minX: -5, minY: -5, maxX: 5, maxY: 5 };
  const xs = finite.map((n) => n.x);
  const ys = finite.map((n) => n.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

export function nodeMap(model: Pick<ISModel, "nodes">) {
  return new Map(model.nodes.map((n) => [n.id, n] as const));
}

export interface IMemberGeometry {
  i: ISNode;
  j: ISNode;
  length: number;
  cos: number;
  sin: number;
}

export function memberGeometry(
  member: ISMember,
  nodes: Map<string, ISNode>,
): IMemberGeometry | null {
  const i = nodes.get(member.from);
  const j = nodes.get(member.to);
  if (!i || !j) return null;
  const dx = j.x - i.x;
  const dy = j.y - i.y;
  const length = Math.hypot(dx, dy);
  if (!(length > 0)) return null;
  return { i, j, length, cos: dx / length, sin: dy / length };
}

/** Distancia de un punto a un segmento y parámetro t (0..1) del punto más cercano. */
export function pointToSegment(
  p: { x: number; y: number },
  a: { x: number; y: number },
  b: { x: number; y: number },
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  const cx = a.x + t * dx;
  const cy = a.y + t * dy;
  return { distance: Math.hypot(p.x - cx, p.y - cy), t, x: cx, y: cy };
}

/** Paso "redondo" (1, 2 o 5 × 10ⁿ) más cercano por encima de `raw`. */
export function niceStep(raw: number) {
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const exp = Math.floor(Math.log10(raw));
  const base = raw / 10 ** exp;
  const nice = base <= 1 ? 1 : base <= 2 ? 2 : base <= 5 ? 5 : 10;
  return nice * 10 ** exp;
}

/** Formatea un número para etiquetas: hasta 3 decimales significativos y sin ceros de más. */
export function formatNumber(value: number, digits = 3) {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  // ruido numérico de la solución (p. ej. −9e-14 en una reacción que vale 0)
  if (abs < 1e-12) return "0";
  if (abs < 1e-3 || abs >= 1e6) return value.toExponential(2);
  const rounded = Number(value.toFixed(digits));
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

/** Siguiente nombre libre con un prefijo: v1, v2… (no reutiliza nombres ocupados). */
export function nextFreeName(prefix: string, taken: Iterable<string>) {
  const used = new Set(taken);
  let n = 1;
  for (const name of used) {
    const match = new RegExp(`^${prefix}(\\d+)$`).exec(name);
    if (match) n = Math.max(n, Number(match[1]) + 1);
  }
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}
