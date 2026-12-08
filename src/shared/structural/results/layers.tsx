"use client";

import { Fragment } from "react";

import { formatNumber, memberGeometry, nodeMap } from "../model/geometry";
import { ISModel } from "../model/types";
import { useViewport } from "../viewport/viewport";
import { Arrow, Label, MomentArrow } from "../layers/primitives";
import { deflectedShape } from "../diagrams/diagrams";
import { ICaseResults } from "./types";

export interface ICurvePoint {
  x: number;
  value: number;
}

export interface IDiagramStyle {
  positive: string;
  negative: string;
}

export const diagramStyles: Record<"N" | "V" | "M", IDiagramStyle> = {
  N: { positive: "#2563eb", negative: "#dc2626" },
  V: { positive: "#0d9488", negative: "#c2410c" },
  M: { positive: "#7c3aed", negative: "#db2777" },
};

/** Máximo valor absoluto de un conjunto de curvas (para escalar). */
export function maxAbs(curves: Record<string, ICurvePoint[]>[]) {
  let m = 0;
  for (const set of curves)
    for (const list of Object.values(set)) for (const p of list) m = Math.max(m, Math.abs(p.value));
  return m;
}

/**
 * Dibuja una curva por barra, perpendicular a la barra. Los tramos positivos y
 * negativos se rellenan con colores distintos. `flip` dibuja los positivos hacia −y
 * local (momento del lado de la tracción).
 */
export function MemberCurveLayer({
  model,
  curves,
  worldPerUnit,
  style,
  flip = false,
  showValues = true,
  outlineOnly = false,
  dashed = false,
  labelFilter,
}: {
  model: ISModel;
  curves: Record<string, ICurvePoint[]>;
  /** Unidades de dibujo (mundo) por unidad de fuerza: el diagrama escala con el zoom. */
  worldPerUnit: number;
  style: IDiagramStyle;
  flip?: boolean;
  showValues?: boolean;
  outlineOnly?: boolean;
  dashed?: boolean;
  /** Decide qué etiquetas dibujar (por defecto: extremos y valores en los nudos). */
  labelFilter?: (memberId: string, p: ICurvePoint, role: "end" | "max" | "min") => boolean;
}) {
  const { toScreen, view } = useViewport();
  const nodes = nodeMap(model);
  const sign = flip ? -1 : 1;
  const pxPerUnit = worldPerUnit * view.k;

  return (
    <g>
      {model.members.map((m) => {
        const pts = curves[m.id];
        const g = memberGeometry(m, nodes);
        if (!pts || pts.length < 2 || !g) return null;
        const a = toScreen(g.i.x, g.i.y);
        const b = toScreen(g.j.x, g.j.y);
        const lenPx = Math.hypot(b.x - a.x, b.y - a.y);
        const ux = (b.x - a.x) / lenPx;
        const uy = (b.y - a.y) / lenPx;
        const nx = uy;
        const ny = -ux;
        const base = (x: number) => ({
          x: a.x + (ux * x * lenPx) / g.length,
          y: a.y + (uy * x * lenPx) / g.length,
        });
        const off = (p: ICurvePoint) => {
          const s = base(p.x);
          const d = sign * p.value * pxPerUnit;
          return { x: s.x + nx * d, y: s.y + ny * d };
        };

        // separa en tramos del mismo signo, insertando el cruce por cero
        const runs: { positive: boolean; points: ICurvePoint[] }[] = [];
        for (let k = 0; k < pts.length; k++) {
          const p = pts[k];
          const positive = p.value >= 0;
          const current = runs.at(-1);
          if (!current) {
            runs.push({ positive, points: [p] });
            continue;
          }
          const prev = current.points.at(-1)!;
          if (positive !== current.positive && prev.value !== 0 && p.value !== 0 && p.x !== prev.x) {
            const t = prev.value / (prev.value - p.value);
            const zero = { x: prev.x + (p.x - prev.x) * t, value: 0 };
            current.points.push(zero);
            runs.push({ positive, points: [zero, p] });
          } else if (positive !== current.positive && prev.x === p.x) {
            current.points.push({ x: p.x, value: 0 });
            runs.push({ positive, points: [{ x: p.x, value: 0 }, p] });
          } else {
            current.points.push(p);
          }
        }

        const outline = pts.map(off);
        const labels = showValues ? labelPoints(pts) : [];

        return (
          <g key={m.id}>
            {!outlineOnly &&
              runs.map((run, k) => {
                const first = base(run.points[0].x);
                const last = base(run.points.at(-1)!.x);
                const poly = [first, ...run.points.map(off), last];
                return (
                  <polygon
                    key={k}
                    points={poly.map((p) => `${p.x},${p.y}`).join(" ")}
                    fill={run.positive ? style.positive : style.negative}
                    fillOpacity={0.22}
                    stroke="none"
                  />
                );
              })}
            <polyline
              points={outline.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke={style.positive}
              strokeWidth={1.6}
              strokeDasharray={dashed ? "5 4" : undefined}
            />
            {/* líneas de cierre en los extremos */}
            {!outlineOnly && (
              <>
                <line x1={a.x} y1={a.y} x2={outline[0].x} y2={outline[0].y} stroke={style.positive} strokeWidth={1} />
                <line x1={b.x} y1={b.y} x2={outline.at(-1)!.x} y2={outline.at(-1)!.y} stroke={style.positive} strokeWidth={1} />
              </>
            )}
            {labels
              .filter((l) => !labelFilter || labelFilter(m.id, l.point, l.role))
              .map((l, k) => {
                const p = off(l.point);
                const extra = (l.point.value * sign >= 0 ? 1 : -1) * 10;
                return (
                  <Label
                    key={k}
                    x={p.x + nx * extra}
                    y={p.y + ny * extra}
                    size={11}
                    weight={l.role === "end" ? 400 : 600}
                    className="fill-foreground"
                  >
                    {formatNumber(l.point.value, 2)}
                  </Label>
                );
              })}
          </g>
        );
      })}
    </g>
  );
}

/** Elige qué valores rotular: extremos de la barra y máximos/mínimos interiores. */
function labelPoints(pts: ICurvePoint[]) {
  const out: { point: ICurvePoint; role: "end" | "max" | "min" }[] = [];
  const first = pts[0];
  const last = pts.at(-1)!;
  const eps = 1e-9;
  if (Math.abs(first.value) > eps) out.push({ point: first, role: "end" });
  if (Math.abs(last.value) > eps) out.push({ point: last, role: "end" });
  let max = first;
  let min = first;
  for (const p of pts) {
    if (p.value > max.value) max = p;
    if (p.value < min.value) min = p;
  }
  const span = Math.max(Math.abs(max.value), Math.abs(min.value)) || 1;
  const distinct = (p: ICurvePoint) => out.every((o) => Math.abs(o.point.value - p.value) > 0.02 * span);
  if (Math.abs(max.value) > eps && distinct(max) && max !== first && max !== last) out.push({ point: max, role: "max" });
  if (Math.abs(min.value) > eps && distinct(min) && min !== first && min !== last) out.push({ point: min, role: "min" });
  return out;
}

/** Deformada amplificada por `factor`, con la estructura original como referencia. */
export function DeformedLayer({
  model,
  results,
  factor,
  showValues,
}: {
  model: ISModel;
  results: ICaseResults;
  factor: number;
  showValues: boolean;
}) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(model);
  return (
    <g>
      {model.members.map((m) => {
        const g = memberGeometry(m, nodes);
        const r = results.members[m.id];
        if (!g || !r) return null;
        const shape = deflectedShape({ length: r.length, endForces: r.endForces, loads: r.loads, EI: r.EI, localDisp: r.localDisp });
        const pts = shape.map((p) => {
          const wx = g.i.x + p.x * g.cos + factor * (p.u * g.cos - p.v * g.sin);
          const wy = g.i.y + p.x * g.sin + factor * (p.u * g.sin + p.v * g.cos);
          return toScreen(wx, wy);
        });
        return (
          <polyline
            key={m.id}
            points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="#0ea5e9"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        );
      })}
      {model.nodes.map((n) => {
        const d = results.displacements[n.id];
        if (!d) return null;
        const p = toScreen(n.x + factor * d.ux, n.y + factor * d.uy);
        const moved = Math.hypot(d.ux, d.uy) > 0;
        return (
          <g key={n.id}>
            <circle cx={p.x} cy={p.y} r={4} fill="#0ea5e9" />
            {showValues && moved && (
              <Label x={p.x + 8} y={p.y + 14} anchor="start" size={10} className="fill-sky-700 dark:fill-sky-300">
                {`(${formatNumber(d.ux, 4)}, ${formatNumber(d.uy, 4)})`}
              </Label>
            )}
          </g>
        );
      })}
    </g>
  );
}

const REACTION = 46;

export function ReactionsLayer({
  model,
  results,
  dofPerNode,
}: {
  model: ISModel;
  results: ICaseResults;
  dofPerNode: 2 | 3;
}) {
  const { toScreen } = useViewport();
  const color = "#16a34a";
  return (
    <g>
      {model.nodes.map((n) => {
        const r = results.reactions[n.id];
        if (!r) return null;
        const p = toScreen(n.x, n.y);
        const tol = 1e-9;
        return (
          <g key={n.id}>
            {r.restrained.x && Math.abs(r.fx) > tol && (
              // horizontal, a la izquierda del apoyo, apuntando en el sentido de la reacción
              <Fragment>
                <Arrow
                  from={{ x: p.x - 18 - (r.fx > 0 ? REACTION : 0), y: p.y + 30 }}
                  to={{ x: p.x - 18 - (r.fx > 0 ? 0 : REACTION), y: p.y + 30 }}
                  color={color}
                  width={2.4}
                />
                <Label x={p.x - 18 - REACTION / 2} y={p.y + 44} size={11} weight={600} className="fill-green-700 dark:fill-green-400">
                  {formatNumber(Math.abs(r.fx), 2)}
                </Label>
              </Fragment>
            )}
            {r.restrained.y && Math.abs(r.fy) > tol && (
              // vertical, debajo del apoyo
              <Fragment>
                <Arrow
                  from={{ x: p.x, y: p.y + 22 + (r.fy > 0 ? REACTION : 0) }}
                  to={{ x: p.x, y: p.y + 22 + (r.fy > 0 ? 0 : REACTION) }}
                  color={color}
                  width={2.4}
                />
                <Label x={p.x + 6} y={p.y + 22 + REACTION} anchor="start" size={11} weight={600} className="fill-green-700 dark:fill-green-400">
                  {formatNumber(Math.abs(r.fy), 2)}
                </Label>
              </Fragment>
            )}
            {dofPerNode === 3 && r.restrained.z && Math.abs(r.mz) > tol && (
              <Fragment>
                <MomentArrow c={p} radius={26} clockwise={r.mz < 0} color={color} />
                <Label x={p.x + 30} y={p.y - 24} anchor="start" size={11} weight={600} className="fill-green-700 dark:fill-green-400">
                  {formatNumber(Math.abs(r.mz), 2)}
                </Label>
              </Fragment>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Marca un punto sobre una barra (lectura con el dedo o el mouse). */
export function ProbeMarker({ model, memberId, x }: { model: ISModel; memberId: string; x: number }) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(model);
  const m = model.members.find((mm) => mm.id === memberId);
  const g = m && memberGeometry(m, nodes);
  if (!g) return null;
  const p = toScreen(g.i.x + x * g.cos, g.i.y + x * g.sin);
  return (
    <g pointerEvents="none">
      <circle cx={p.x} cy={p.y} r={9} className="fill-amber-400/30 stroke-amber-500" strokeWidth={2} />
      <circle cx={p.x} cy={p.y} r={2.5} className="fill-amber-600" />
    </g>
  );
}

/**
 * Axiales de armadura: cada barra se pinta azul (tracción) o roja (compresión), con
 * grosor proporcional a |N| y el valor en el centro. Es la forma habitual en armaduras.
 */
export function AxialColorLayer({
  model,
  results,
  showValues,
}: {
  model: ISModel;
  results: ICaseResults;
  showValues: boolean;
}) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(model);
  let peak = 0;
  for (const r of Object.values(results.members)) peak = Math.max(peak, Math.abs(r.endForces[0]));
  return (
    <g>
      {model.members.map((m) => {
        const g = memberGeometry(m, nodes);
        const r = results.members[m.id];
        if (!g || !r) return null;
        const N = -r.endForces[0];
        const a = toScreen(g.i.x, g.i.y);
        const b = toScreen(g.j.x, g.j.y);
        const zero = Math.abs(N) <= 1e-9 * Math.max(peak, 1);
        const color = zero ? "#94a3b8" : N > 0 ? diagramStyles.N.positive : diagramStyles.N.negative;
        const width = zero ? 2 : 2.5 + (peak > 0 ? (5.5 * Math.abs(N)) / peak : 0);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        return (
          <g key={m.id}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={zero ? "4 4" : undefined} />
            {showValues && (
              <Label x={mx} y={my + 4} size={11} weight={600} className="fill-foreground">
                {zero ? "0" : `${formatNumber(N, 2)}`}
              </Label>
            )}
          </g>
        );
      })}
    </g>
  );
}
