"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { formatNumber } from "../model/geometry";
import { DiagramKind, extremes, internalForcesAt, sampleMember } from "../diagrams/diagrams";
import { diagramStyles } from "./layers";
import { IMemberResults } from "./types";

const H = 200;
const PAD = { left: 16, right: 16, top: 30, bottom: 30 };

const titles: Record<DiagramKind, string> = {
  N: "Fuerza axial N",
  V: "Fuerza cortante V",
  M: "Momento flector M",
};

/**
 * Diagrama de una sola barra con x de i a j. El momento se dibuja hacia abajo cuando es
 * positivo (del lado de la tracción), como en los libros de análisis estructural.
 */
export function MemberDiagramChart({ member, kind, name }: { member: IMemberResults; kind: DiagramKind; name?: string }) {
  const input = useMemo(
    () => ({ length: member.length, endForces: member.endForces, loads: member.loads }),
    [member],
  );
  const samples = useMemo(() => sampleMember(input, 80), [input]);
  const { max, min } = useMemo(() => extremes(input, kind), [input, kind]);
  const [probeX, setProbeX] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  // el viewBox usa el ancho real para que el texto conserve su tamaño en el celular
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(240, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const L = member.length;
  const peak = Math.max(Math.abs(max.value), Math.abs(min.value)) || 1;
  const flip = kind === "M" ? 1 : -1; // en SVG y crece hacia abajo
  const halfH = (H - PAD.top - PAD.bottom) / 2;
  const sx = (x: number) => PAD.left + (x / L) * (W - PAD.left - PAD.right);
  const sy = (v: number) => PAD.top + halfH + flip * (v / peak) * halfH;
  const y0 = sy(0);
  const style = diagramStyles[kind];

  const area = [`${sx(0)},${y0}`, ...samples.map((s) => `${sx(s.x)},${sy(s[kind])}`), `${sx(L)},${y0}`].join(" ");
  const line = samples.map((s) => `${sx(s.x)},${sy(s[kind])}`).join(" ");

  const onPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const x = ((px - PAD.left) / (W - PAD.left - PAD.right)) * L;
    setProbeX(Math.max(0, Math.min(L, x)));
  };

  const probeValue = probeX === null ? null : internalForcesAt(input, probeX)[kind];
  const marks = [
    { x: 0, value: samples[0]?.[kind] ?? 0 },
    { x: L, value: samples.at(-1)?.[kind] ?? 0 },
    max,
    min,
  ].filter((m, k, all) => Math.abs(m.value) > 1e-9 && all.findIndex((o) => Math.abs(o.x - m.x) < L * 0.04 && Math.abs(o.value - m.value) < peak * 0.03) === k);

  return (
    <figure className="w-full max-w-2xl rounded-lg border bg-card p-2">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 px-1 text-sm">
        <span className="font-medium">
          {titles[kind]}
          {name ? ` · ${name}` : ""}
        </span>
        <span className="font-mono text-xs text-muted-foreground">
          {probeX === null
            ? `máx ${formatNumber(max.value, 3)} · mín ${formatNumber(min.value, 3)}`
            : `x = ${formatNumber(probeX, 3)} → ${formatNumber(probeValue!, 3)}`}
        </span>
      </figcaption>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full touch-none select-none"
        style={{ height: H }}
        role="img"
        aria-label={`${titles[kind]} de la barra ${name ?? ""}`}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={() => setProbeX(null)}
      >
        <polygon points={area} fill={style.positive} fillOpacity={0.18} />
        <polyline points={line} fill="none" stroke={style.positive} strokeWidth={2} />
        <line x1={sx(0)} y1={y0} x2={sx(L)} y2={y0} className="stroke-foreground" strokeWidth={2} />
        <circle cx={sx(0)} cy={y0} r={4} className="fill-foreground" />
        <circle cx={sx(L)} cy={y0} r={4} className="fill-foreground" />
        <text x={sx(0)} y={H - 8} fontSize={12} className="fill-muted-foreground">
          i
        </text>
        <text x={sx(L)} y={H - 8} fontSize={12} textAnchor="end" className="fill-muted-foreground">
          j · L = {formatNumber(L, 3)}
        </text>
        {marks.map((m, k) => {
          const below = flip * m.value > 0;
          const anchor = m.x < L * 0.1 ? "start" : m.x > L * 0.9 ? "end" : "middle";
          return (
            <text
              key={k}
              x={sx(m.x)}
              y={sy(m.value) + (below ? 16 : -7)}
              fontSize={12}
              fontWeight={600}
              textAnchor={anchor}
              className="fill-foreground"
              style={{ paintOrder: "stroke", stroke: "hsl(var(--card))", strokeWidth: 3 }}
            >
              {formatNumber(m.value, 2)}
            </text>
          );
        })}
        {probeX !== null && (
          <g pointerEvents="none">
            <line x1={sx(probeX)} y1={PAD.top - 10} x2={sx(probeX)} y2={H - PAD.bottom + 6} stroke="#f59e0b" strokeDasharray="4 3" />
            <circle cx={sx(probeX)} cy={sy(probeValue!)} r={5} fill="#f59e0b" />
          </g>
        )}
      </svg>
    </figure>
  );
}
