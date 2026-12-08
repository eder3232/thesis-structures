"use client";

import { Fragment } from "react";

import { formatNumber, memberGeometry, nodeMap } from "../model/geometry";
import { ISModel, ISNode, supportKind } from "../model/types";
import { IPoint, useViewport } from "../viewport/viewport";
import { Arrow, Label, MomentArrow } from "./primitives";

export interface IModelLayerOptions {
  showNodeNames?: boolean;
  showMemberNames?: boolean;
  showLoads?: boolean;
  /** Categorías de carga visibles; vacío o ausente = todas. */
  categories?: string[];
  selected?: Set<string>;
  highlighted?: Set<string>;
  errors?: Set<string>;
  /** Atenúa la estructura (por ejemplo, debajo de un diagrama de resultados). */
  muted?: boolean;
}

const SUPPORT = 12;

export function ModelLayer({ model, options = {} }: { model: ISModel; options?: IModelLayerOptions }) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(model);
  const {
    showNodeNames = true,
    showMemberNames = false,
    showLoads = true,
    selected,
    highlighted,
    errors,
    muted,
  } = options;

  const memberClass = (id: string) =>
    errors?.has(id)
      ? "stroke-red-500"
      : selected?.has(id)
        ? "stroke-sky-500"
        : highlighted?.has(id)
          ? "stroke-amber-500"
          : muted
            ? "stroke-muted-foreground/50"
            : "stroke-foreground";

  const nodeClass = (id: string) =>
    errors?.has(id)
      ? "fill-red-500"
      : selected?.has(id)
        ? "fill-sky-500"
        : highlighted?.has(id)
          ? "fill-amber-500"
          : muted
            ? "fill-muted-foreground/60"
            : "fill-foreground";

  return (
    <g>
      {showLoads && <MemberLoadsLayer model={model} categories={options.categories} />}

      {model.members.map((m) => {
        const g = memberGeometry(m, nodes);
        if (!g) return null;
        const a = toScreen(g.i.x, g.i.y);
        const b = toScreen(g.j.x, g.j.y);
        const isSel = selected?.has(m.id);
        return (
          <g key={m.id}>
            {isSel && (
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-sky-500/30" strokeWidth={12} strokeLinecap="round" />
            )}
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              className={memberClass(m.id)}
              strokeWidth={muted ? 2 : 3}
              strokeLinecap="round"
            />
            {showMemberNames && (
              <Label x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 10} className="fill-muted-foreground" size={11}>
                {m.name}
              </Label>
            )}
          </g>
        );
      })}

      {model.nodes.map((n) => (
        <Support key={`s-${n.id}`} node={n} dofPerNode={model.dofPerNode} muted={muted} />
      ))}

      {showLoads && <NodeLoadsLayer model={model} categories={options.categories} />}

      {model.nodes.map((n) => {
        const p = toScreen(n.x, n.y);
        return (
          <g key={n.id}>
            {selected?.has(n.id) && <circle cx={p.x} cy={p.y} r={11} className="fill-sky-500/25" />}
            <circle cx={p.x} cy={p.y} r={muted ? 3 : 4.5} className={nodeClass(n.id)} />
            {showNodeNames && (
              <Label x={p.x + 10} y={p.y - 12} anchor="start" className="fill-violet-600 dark:fill-violet-400" size={12} weight={600}>
                {n.name}
              </Label>
            )}
          </g>
        );
      })}
    </g>
  );
}

function Hatch({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const lines = [];
  for (let x = x1; x <= x2 + 0.1; x += 5) {
    lines.push(<line key={x} x1={x} y1={y} x2={x - 5} y2={y + 6} className="stroke-muted-foreground" strokeWidth={1} />);
  }
  return (
    <g>
      <line x1={x1 - 3} x2={x2 + 3} y1={y} y2={y} className="stroke-muted-foreground" strokeWidth={2} />
      {lines}
    </g>
  );
}

export function Support({ node, dofPerNode, muted }: { node: ISNode; dofPerNode: 2 | 3; muted?: boolean }) {
  const { toScreen } = useViewport();
  const kind = supportKind(node.restraints, dofPerNode);
  if (kind === "free") return null;
  const p = toScreen(node.x, node.y);
  const s = SUPPORT;
  const opacity = muted ? 0.5 : 1;
  const triangle = (
    <polygon
      points={`0,0 ${-s * 0.8},${s} ${s * 0.8},${s}`}
      className="fill-amber-200 stroke-amber-700 dark:fill-amber-900/60 dark:stroke-amber-400"
      strokeWidth={1.5}
    />
  );

  let body: JSX.Element;
  switch (kind) {
    case "fixed":
      body = (
        <g>
          <rect x={-s} y={0} width={2 * s} height={4} className="fill-amber-700 dark:fill-amber-400" />
          <Hatch x1={-s} x2={s} y={4} />
        </g>
      );
      break;
    case "pinned":
      body = (
        <g>
          {triangle}
          <Hatch x1={-s} x2={s} y={s} />
        </g>
      );
      break;
    case "rollerY":
      body = (
        <g>
          {triangle}
          <circle cx={-s * 0.45} cy={s + 3} r={2.6} className="fill-none stroke-amber-700 dark:stroke-amber-400" strokeWidth={1.2} />
          <circle cx={s * 0.45} cy={s + 3} r={2.6} className="fill-none stroke-amber-700 dark:stroke-amber-400" strokeWidth={1.2} />
          <Hatch x1={-s} x2={s} y={s + 6} />
        </g>
      );
      break;
    case "rollerX":
      body = (
        <g transform="rotate(90)">
          {triangle}
          <circle cx={-s * 0.45} cy={s + 3} r={2.6} className="fill-none stroke-amber-700 dark:stroke-amber-400" strokeWidth={1.2} />
          <circle cx={s * 0.45} cy={s + 3} r={2.6} className="fill-none stroke-amber-700 dark:stroke-amber-400" strokeWidth={1.2} />
          <Hatch x1={-s} x2={s} y={s + 6} />
        </g>
      );
      break;
    default:
      body = (
        <rect x={-6} y={-6} width={12} height={12} className="fill-none stroke-amber-700 dark:stroke-amber-400" strokeWidth={2} />
      );
  }
  return (
    <g transform={`translate(${p.x} ${p.y})`} opacity={opacity}>
      {body}
    </g>
  );
}

const ARROW = 44;

function categoryColor(model: ISModel, id: string) {
  return model.categories.find((c) => c.id === id)?.color ?? "#e11d48";
}

function visible(categories: string[] | undefined, id: string) {
  return !categories || categories.length === 0 || categories.includes(id);
}

export function NodeLoadsLayer({ model, categories }: { model: ISModel; categories?: string[] }) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(model);
  // agrupa por nudo para escalonar las etiquetas de varias categorías
  const counters = new Map<string, number>();
  return (
    <g>
      {model.nodeLoads
        .filter((l) => visible(categories, l.category))
        .map((l, idx) => {
          const n = nodes.get(l.nodeId);
          if (!n) return null;
          const color = categoryColor(model, l.category);
          const p = toScreen(n.x, n.y);
          const stack = counters.get(l.nodeId) ?? 0;
          counters.set(l.nodeId, stack + 1);
          const items: JSX.Element[] = [];
          if (l.fx !== 0) {
            const dir = Math.sign(l.fx);
            const from = { x: p.x - dir * ARROW, y: p.y - stack * 14 };
            items.push(
              <Fragment key="fx">
                <Arrow from={from} to={{ x: p.x - dir * 6, y: p.y - stack * 14 }} color={color} />
                <Label x={from.x} y={from.y - 9} size={11} className="fill-foreground">
                  {formatNumber(Math.abs(l.fx))}
                </Label>
              </Fragment>,
            );
          }
          if (l.fy !== 0) {
            const dir = Math.sign(l.fy); // +y global = hacia arriba en pantalla
            const from = { x: p.x + stack * 14, y: p.y + dir * ARROW };
            items.push(
              <Fragment key="fy">
                <Arrow from={from} to={{ x: p.x + stack * 14, y: p.y + dir * 6 }} color={color} />
                <Label x={from.x + 6} y={from.y + dir * 8} anchor="start" size={11}>
                  {formatNumber(Math.abs(l.fy))}
                </Label>
              </Fragment>,
            );
          }
          if (l.mz !== 0 && model.dofPerNode === 3) {
            items.push(
              <Fragment key="mz">
                <MomentArrow c={p} radius={18 + stack * 6} clockwise={l.mz < 0} color={color} />
                <Label x={p.x - 24 - stack * 6} y={p.y - 20 - stack * 6} size={11}>
                  {formatNumber(Math.abs(l.mz))}
                </Label>
              </Fragment>,
            );
          }
          return <g key={`${l.nodeId}-${l.category}-${idx}`}>{items}</g>;
        })}
    </g>
  );
}

export function MemberLoadsLayer({ model, categories }: { model: ISModel; categories?: string[] }) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(model);
  const stackByMember = new Map<string, number>();

  return (
    <g>
      {model.memberLoads
        .filter((l) => visible(categories, l.category) && l.value !== 0)
        .map((l, idx) => {
          const member = model.members.find((m) => m.id === l.memberId);
          if (!member) return null;
          const g = memberGeometry(member, nodes);
          if (!g) return null;
          const color = categoryColor(model, l.category);
          const a = toScreen(g.i.x, g.i.y);
          const b = toScreen(g.j.x, g.j.y);
          const lenPx = Math.hypot(b.x - a.x, b.y - a.y);
          if (lenPx < 1) return null;
          const ux = (b.x - a.x) / lenPx;
          const uy = (b.y - a.y) / lenPx;
          // normal de pantalla correspondiente a +y local (y local gira +90° respecto a x local)
          const nx = uy;
          const ny = -ux;
          const stack = stackByMember.get(l.memberId) ?? 0;
          stackByMember.set(l.memberId, stack + 1);
          const offset = 6 + stack * 30;
          const height = 22;
          const dir = Math.sign(l.value); // positivo = hacia −y local
          const at = (s: number, off: number) => ({
            x: a.x + ux * s * lenPx + nx * off,
            y: a.y + uy * s * lenPx + ny * off,
          });
          const key = `${l.memberId}-${l.category}-${idx}`;

          if (l.type === "uniform" || l.type === "partial") {
            const s0 = l.type === "uniform" ? 0 : Math.max(0, (l.a ?? 0) / g.length);
            const s1 = l.type === "uniform" ? 1 : Math.min(1, (l.b ?? g.length) / g.length);
            if (s1 <= s0) return null;
            const count = Math.max(2, Math.round(((s1 - s0) * lenPx) / 22));
            const arrows = [];
            for (let k = 0; k <= count; k++) {
              const s = s0 + ((s1 - s0) * k) / count;
              const tail = dir > 0 ? at(s, offset + height) : at(s, offset);
              const head = dir > 0 ? at(s, offset) : at(s, offset + height);
              arrows.push(<Arrow key={k} from={tail} to={head} color={color} width={1.3} head={6} />);
            }
            const t0 = at(s0, offset + height);
            const t1 = at(s1, offset + height);
            const mid = at((s0 + s1) / 2, offset + height + 10);
            return (
              <g key={key} opacity={0.9}>
                <line x1={t0.x} y1={t0.y} x2={t1.x} y2={t1.y} stroke={color} strokeWidth={1.3} />
                {arrows}
                <Label x={mid.x} y={mid.y} size={11}>
                  {formatNumber(Math.abs(l.value))}
                </Label>
              </g>
            );
          }

          const s = Math.min(1, Math.max(0, (l.a ?? 0) / g.length));
          if (l.type === "point") {
            const tail = dir > 0 ? at(s, offset + ARROW) : at(s, offset);
            const head = dir > 0 ? at(s, offset) : at(s, offset + ARROW);
            const label = at(s, offset + ARROW + 10);
            return (
              <g key={key}>
                <Arrow from={tail} to={head} color={color} />
                <Label x={label.x} y={label.y} size={11}>
                  {formatNumber(Math.abs(l.value))}
                </Label>
              </g>
            );
          }
          const c = at(s, 0);
          const label = at(s, 30);
          return (
            <g key={key}>
              {/* momento horario positivo; la pantalla conserva el sentido de giro */}
              <MomentArrow c={c} radius={14} clockwise={l.value > 0} color={color} />
              <Label x={label.x} y={label.y} size={11}>
                {formatNumber(Math.abs(l.value))}
              </Label>
            </g>
          );
        })}
    </g>
  );
}

export type { IPoint };
