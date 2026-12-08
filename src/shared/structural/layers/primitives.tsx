"use client";

import { IPoint } from "../viewport/viewport";

/** Flecha en pantalla de `from` a `to` con la punta en `to`. */
export function Arrow({
  from,
  to,
  color,
  width = 2,
  head = 8,
}: {
  from: IPoint;
  to: IPoint;
  color: string;
  width?: number;
  head?: number;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  const ux = dx / len;
  const uy = dy / len;
  const bx = to.x - ux * head;
  const by = to.y - uy * head;
  const px = -uy * head * 0.5;
  const py = ux * head * 0.5;
  return (
    <g>
      <line x1={from.x} y1={from.y} x2={bx} y2={by} stroke={color} strokeWidth={width} />
      <polygon
        points={`${to.x},${to.y} ${bx + px},${by + py} ${bx - px},${by - py}`}
        fill={color}
      />
    </g>
  );
}

/** Flecha curva para momentos, centrada en `c`. `clockwise` en sentido de pantalla. */
export function MomentArrow({
  c,
  radius = 16,
  clockwise,
  color,
}: {
  c: IPoint;
  radius?: number;
  clockwise: boolean;
  color: string;
}) {
  const start = Math.PI * 0.85;
  const end = Math.PI * 2.15;
  const a0 = clockwise ? start : end;
  const a1 = clockwise ? end : start;
  // en pantalla y crece hacia abajo: un ángulo creciente gira en sentido horario
  const p0 = { x: c.x + radius * Math.cos(a0), y: c.y + radius * Math.sin(a0) };
  const p1 = { x: c.x + radius * Math.cos(a1), y: c.y + radius * Math.sin(a1) };
  const sweep = clockwise ? 1 : 0;
  const tangent = clockwise ? a1 + Math.PI / 2 : a1 - Math.PI / 2;
  const head = 7;
  const tx = Math.cos(tangent);
  const ty = Math.sin(tangent);
  const bx = p1.x - tx * head;
  const by = p1.y - ty * head;
  return (
    <g>
      <path
        d={`M ${p0.x} ${p0.y} A ${radius} ${radius} 0 1 ${sweep} ${p1.x} ${p1.y}`}
        fill="none"
        stroke={color}
        strokeWidth={2}
      />
      <polygon
        points={`${p1.x},${p1.y} ${bx - ty * head * 0.5},${by + tx * head * 0.5} ${bx + ty * head * 0.5},${by - tx * head * 0.5}`}
        fill={color}
      />
    </g>
  );
}

/** Texto legible sobre cualquier fondo (con contorno del color de fondo). */
export function Label({
  x,
  y,
  children,
  className = "fill-foreground",
  anchor = "middle",
  size = 12,
  weight,
  style,
}: {
  x: number;
  y: number;
  children: React.ReactNode;
  className?: string;
  anchor?: "start" | "middle" | "end";
  size?: number;
  weight?: number;
  style?: React.CSSProperties;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="middle"
      className={`${className} stroke-background`}
      style={{ fontSize: size, paintOrder: "stroke", strokeWidth: 3, fontWeight: weight, ...style }}
    >
      {children}
    </text>
  );
}
