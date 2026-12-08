"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

import { formatNumber, memberGeometry, modelBounds, nodeMap } from "../model/geometry";
import { ModelLayer } from "../layers/modelLayers";
import { Arrow, Label, MomentArrow } from "../layers/primitives";
import { StructureViewport, useViewport } from "../viewport/viewport";
import { IDof, IProcedureData, IProcedureElement, cellContributions, elementColor, elementMatrices } from "./procedure";
import { PracticeMode } from "./practiceMode";
import { ICellStyle, IMatrixFormat, MatrixFormatContext, MatrixGrid, formatCell, tint } from "./matrixGrid";

type Tab = "dofs" | "element" | "transform" | "assembly" | "partition" | "practice";

const TABS: { id: Tab; label: string; short: string }[] = [
  { id: "dofs", label: "1. Grados de libertad", short: "GDL" },
  { id: "element", label: "2. Elemento", short: "Elem." },
  { id: "transform", label: "3. Transformación", short: "Transf." },
  { id: "assembly", label: "4. Ensamblaje", short: "Ensam." },
  { id: "partition", label: "5. Partición", short: "Partic." },
  { id: "practice", label: "6. Práctica", short: "Práctica" },
];

/** Margen para que las flechas y números de los GDL no se corten en los bordes. */
function paddedBounds(data: IProcedureData) {
  const b = modelBounds(data.model.nodes);
  const m = 0.18 * Math.max(b.maxX - b.minX, b.maxY - b.minY, 1);
  return { minX: b.minX - m, minY: b.minY - m, maxX: b.maxX + m, maxY: b.maxY + m };
}

const RESTRICTED = "#ea580c";
const FREE = "#2563eb";

const localLabels = (dofPerNode: 2 | 3) =>
  dofPerNode === 3 ? ["uᵢ", "vᵢ", "θᵢ", "uⱼ", "vⱼ", "θⱼ"] : ["uᵢ", "uⱼ"];
const globalLabels = (dofPerNode: 2 | 3) =>
  dofPerNode === 3 ? ["Xᵢ", "Yᵢ", "θᵢ", "Xⱼ", "Yⱼ", "θⱼ"] : ["Xᵢ", "Yᵢ", "Xⱼ", "Yⱼ"];

/**
 * Explorador interactivo del método de rigidez: numeración de GDL, matrices de cada
 * elemento, transformación de ejes, ensamblaje paso a paso y partición de K.
 */
export function ProcedureExplorer({ data }: { data: IProcedureData }) {
  const [tab, setTab] = useState<Tab>("dofs");
  const [format, setFormat] = useState<IMatrixFormat>({ digits: 2, scientific: false });
  const [elementIndex, setElementIndex] = useState(0);
  const element = data.elements[Math.min(elementIndex, data.elements.length - 1)];

  return (
    <MatrixFormatContext.Provider value={format}>
      <section className="flex flex-col gap-4 rounded-xl border bg-card p-3 sm:p-4" aria-label="Explorador del método de rigidez">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Explora el método paso a paso</h3>
          <div className="flex items-center gap-2 text-xs">
            <label className="flex items-center gap-1">
              Decimales
              <select
                value={format.digits}
                onChange={(e) => setFormat({ ...format, digits: Number(e.target.value) })}
                className="h-9 rounded-md border bg-background px-2"
              >
                {[0, 1, 2, 3, 4, 6].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={format.scientific}
                onChange={(e) => setFormat({ ...format, scientific: e.target.checked })}
              />
              Científica
            </label>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1 sm:grid-cols-6" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "h-10 rounded-md px-1 text-xs font-medium sm:text-sm",
                tab === t.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="lg:hidden">{t.short}</span>
              <span className="hidden lg:inline">{t.label}</span>
            </button>
          ))}
        </div>

        {(tab === "element" || tab === "transform") && data.elements.length > 0 && (
          <ElementChips data={data} index={elementIndex} onChange={setElementIndex} />
        )}

        {tab === "dofs" && <DofsView data={data} />}
        {tab === "element" && element && <ElementView data={data} element={element} index={elementIndex} />}
        {tab === "transform" && element && <TransformView data={data} element={element} />}
        {tab === "assembly" && <AssemblyView data={data} />}
        {tab === "partition" && <PartitionView data={data} />}
        {tab === "practice" && <PracticeMode procedure={data} initialLevel={data.dofPerNode === 2 ? "truss" : "beam"} />}
      </section>
    </MatrixFormatContext.Provider>
  );
}

function ElementChips({ data, index, onChange }: { data: IProcedureData; index: number; onChange: (k: number) => void }) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Elemento">
      {data.elements.map((e, k) => (
        <button
          key={e.memberId}
          aria-pressed={k === index}
          onClick={() => onChange(k)}
          className={cn("flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm", k === index ? "border-foreground" : "opacity-70 hover:opacity-100")}
        >
          <span className="h-3 w-3 rounded-full" style={{ background: elementColor(k) }} />
          {e.name}
        </button>
      ))}
    </div>
  );
}

function Explain({ children }: { children: ReactNode }) {
  return <p className="rounded-md bg-muted/60 px-3 py-2 text-sm leading-relaxed">{children}</p>;
}

// --- 1. GDL -------------------------------------------------------------------

/** Flechas de los GDL de cada nudo con su número (naranja: restringido; azul: libre). */
function DofLayer({ data, only, colorOf }: { data: IProcedureData; only?: Set<number>; colorOf?: (d: IDof) => string }) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(data.model);
  const L = 30;
  return (
    <g>
      {data.dofs.map((d) => {
        if (only && !only.has(d.index)) return null;
        const n = nodes.get(d.nodeId);
        if (!n) return null;
        const p = toScreen(n.x, n.y);
        const color = colorOf?.(d) ?? (d.restricted ? RESTRICTED : FREE);
        if (d.axis === "x")
          return (
            <g key={d.index}>
              <Arrow from={{ x: p.x + 6, y: p.y }} to={{ x: p.x + L + 6, y: p.y }} color={color} width={2} />
              <Label x={p.x + L + 14} y={p.y + 4} size={12} weight={700} anchor="start" style={{ fill: color }}>
                {d.user}
              </Label>
            </g>
          );
        if (d.axis === "y")
          return (
            <g key={d.index}>
              <Arrow from={{ x: p.x, y: p.y - 6 }} to={{ x: p.x, y: p.y - L - 6 }} color={color} width={2} />
              <Label x={p.x} y={p.y - L - 12} size={12} weight={700} style={{ fill: color }}>
                {d.user}
              </Label>
            </g>
          );
        return (
          <g key={d.index}>
            <MomentArrow c={p} radius={14} clockwise={false} color={color} />
            <Label x={p.x - 20} y={p.y - 16} size={12} weight={700} style={{ fill: color }}>
              {d.user}
            </Label>
          </g>
        );
      })}
    </g>
  );
}

function DofsView({ data }: { data: IProcedureData }) {
  const bounds = useMemo(() => paddedBounds(data), [data]);
  const free = data.dofs.filter((d) => !d.restricted);
  const restricted = data.dofs.filter((d) => d.restricted);
  return (
    <div className="flex flex-col gap-3">
      <Explain>
        Cada nudo tiene {data.dofPerNode === 3 ? "tres GDL (desplazamiento en X, en Y y giro)" : "dos GDL (desplazamiento en X y en Y)"}.
        En <span style={{ color: FREE }} className="font-semibold">azul</span> los libres ({free.length}): sus desplazamientos son las
        incógnitas. En <span style={{ color: RESTRICTED }} className="font-semibold">naranja</span> los restringidos ({restricted.length}):
        allí aparecen las reacciones.
      </Explain>
      <StructureViewport bounds={bounds} insets={{ top: 44 }} className="h-[45vh] min-h-[280px]" ariaLabel="Numeración de grados de libertad" exportName="gdl">
        <ModelLayer model={data.model} options={{ muted: true, showNodeNames: true, showLoads: false }} />
        <DofLayer data={data} />
      </StructureViewport>
      <div className="flex flex-col gap-1">
        <span className="text-sm">Orden de las filas y columnas de K ({data.restrictedFirst ? "restringidos arriba" : "libres arriba"}):</span>
        <div className="flex flex-wrap gap-1 font-mono text-xs">
          {data.dofs.map((d) => (
            <span
              key={d.index}
              className="flex h-8 min-w-8 items-center justify-center rounded px-1.5 font-semibold text-white"
              style={{ background: d.restricted ? RESTRICTED : FREE }}
              title={`${data.model.nodes.find((n) => n.id === d.nodeId)?.name ?? ""} · ${d.axis}`}
            >
              {d.user}
            </span>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">
          Cambia &quot;restringidos arriba/abajo&quot; en la opción de arriba y mira cómo se reordena K.
        </span>
      </div>
    </div>
  );
}

// --- 2. Elemento ------------------------------------------------------------------

function LocalAxesLayer({ element, data, color }: { element: IProcedureElement; data: IProcedureData; color: string }) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(data.model);
  const m = data.model.members.find((mm) => mm.id === element.memberId);
  const g = m && memberGeometry(m, nodes);
  if (!g) return null;
  const a = toScreen(g.i.x, g.i.y);
  const b = toScreen(g.j.x, g.j.y);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const L = 44;
  return (
    <g>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={6} strokeLinecap="round" opacity={0.85} />
      <Arrow from={a} to={{ x: a.x + ux * L, y: a.y + uy * L }} color="#111827" width={2} />
      <Arrow from={a} to={{ x: a.x + uy * L, y: a.y - ux * L }} color="#111827" width={2} />
      <Label x={a.x + ux * (L + 10)} y={a.y + uy * (L + 10) + 4} size={12} weight={700}>
        x&apos;
      </Label>
      <Label x={a.x + uy * (L + 10)} y={a.y - ux * (L + 10) + 4} size={12} weight={700}>
        y&apos;
      </Label>
      <Label x={a.x - 12} y={a.y + 16} size={11} weight={700}>
        i
      </Label>
      <Label x={b.x + 12} y={b.y + 16} size={11} weight={700}>
        j
      </Label>
    </g>
  );
}

function ElementView({ data, element, index }: { data: IProcedureData; element: IProcedureElement; index: number }) {
  const color = elementColor(index);
  const bounds = useMemo(() => paddedBounds(data), [data]);
  const [cell, setCell] = useState<[number, number] | null>(null);
  const own = new Set(element.dofs);
  const userOf = (k: number) => data.dofs[k]?.user ?? "?";
  const contributions = cell ? cellContributions(data, cell[0], cell[1]) : [];
  const frame = data.dofPerNode === 3;

  return (
    <div className="flex flex-col gap-4">
      <Explain>
        La barra <b>{element.name}</b> mide L = {formatNumber(element.length, 4)} y forma{" "}
        {formatNumber((Math.atan2(element.sin, element.cos) * 180) / Math.PI, 2)}° con el eje X (cos = {formatNumber(element.cos, 4)}, sen ={" "}
        {formatNumber(element.sin, 4)}). Sus GDL globales son{" "}
        <b>{element.dofs.map(userOf).join(", ")}</b>: por eso su k global se suma en esas filas y columnas de K.
      </Explain>
      <div className="grid gap-4 lg:grid-cols-2">
        <StructureViewport bounds={bounds} insets={{ top: 44 }} className="h-[38vh] min-h-[260px]" ariaLabel={`Barra ${element.name}`}>
          <ModelLayer model={data.model} options={{ muted: true, showNodeNames: true, showLoads: false }} />
          <LocalAxesLayer element={element} data={data} color={color} />
          <DofLayer data={data} only={own} colorOf={() => color} />
        </StructureViewport>
        <div className="flex flex-col gap-3">
          <MatrixGrid
            caption={<>k local (ejes x&apos;, y&apos;) {frame ? "— EA/L, 12EI/L³, 6EI/L², 4EI/L, 2EI/L" : "— EA/L"}</>}
            matrix={element.kLocal}
            rowLabels={localLabels(data.dofPerNode)}
            colLabels={localLabels(data.dofPerNode)}
            compact
          />
          <MatrixGrid caption="T (transformación de ejes globales a locales)" matrix={element.T} rowLabels={localLabels(data.dofPerNode)} colLabels={globalLabels(data.dofPerNode)} compact />
        </div>
      </div>
      <MatrixGrid
        caption={<>k global = Tᵀ · k · T (filas y columnas con los GDL {element.dofs.map(userOf).join(", ")})</>}
        matrix={element.kGlobal}
        rowLabels={element.dofs.map(userOf)}
        colLabels={element.dofs.map(userOf)}
        cellStyle={() => ({ background: tint(color, 0.14) })}
      />
      <MatrixGrid
        caption="K de la estructura: celdas donde aporta esta barra (toca una celda para ver quién aporta)"
        matrix={data.K}
        rowLabels={data.dofs.map((d) => d.user)}
        colLabels={data.dofs.map((d) => d.user)}
        cellStyle={(i, j) => (own.has(i) && own.has(j) ? { background: tint(color, 0.28) } : undefined)}
        rowStyle={(i) => (own.has(i) ? { background: tint(color, 0.35) } : undefined)}
        colStyle={(j) => (own.has(j) ? { background: tint(color, 0.35) } : undefined)}
        onCellClick={(i, j) => setCell([i, j])}
        selected={cell}
      />
      {cell && <ContributionPanel data={data} cell={cell} contributions={contributions} />}
    </div>
  );
}

function ContributionPanel({
  data,
  cell,
  contributions,
}: {
  data: IProcedureData;
  cell: [number, number];
  contributions: ReturnType<typeof cellContributions>;
}) {
  const format = { digits: 3, scientific: false };
  const [i, j] = cell;
  const r = data.dofs[i]?.user;
  const c = data.dofs[j]?.user;
  return (
    <div className="rounded-md border p-3 text-sm">
      <div className="mb-1 font-medium">
        K[{r}, {c}] = {formatCell(data.K[i][j], format)}
      </div>
      {contributions.length === 0 ? (
        <span className="text-muted-foreground">Ninguna barra une estos GDL: la celda vale 0.</span>
      ) : (
        <div className="flex flex-wrap items-center gap-1 font-mono text-xs">
          {contributions.map((p, k) => (
            <span key={p.element.memberId} className="flex items-center gap-1">
              {k > 0 && <span>+</span>}
              <span className="rounded px-1.5 py-0.5" style={{ background: tint(elementColor(data.elements.indexOf(p.element)), 0.25) }}>
                {p.element.name}: {formatCell(p.value, format)}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// --- 3. Transformación --------------------------------------------------------------

function TransformView({ data, element }: { data: IProcedureData; element: IProcedureElement }) {
  const realAngle = (Math.atan2(element.sin, element.cos) * 180) / Math.PI;
  const [angle, setAngle] = useState(realAngle);
  useEffect(() => setAngle(realAngle), [realAngle, element.memberId]);
  const rad = (angle * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const m = useMemo(
    () => elementMatrices(data.dofPerNode, element.E, element.A, element.I, element.length, c, s),
    [data.dofPerNode, element, c, s],
  );
  const size = 220;
  const o = size / 2;
  const R = 84;
  // posiciones de T que contienen cos θ o sen θ (con un ángulo genérico)
  const trig = useMemo(() => elementMatrices(data.dofPerNode, 1, 1, 1, 1, 0.6, 0.8).T.map((r) => r.map((v) => v !== 0 && v !== 1)), [data.dofPerNode]);
  const tip = { x: o + R * c, y: o - R * s };

  return (
    <div className="flex flex-col gap-4">
      <Explain>
        Mueve el ángulo: la barra gira, sus ejes locales x&apos;, y&apos; giran con ella y cambian T y k global. Con θ = 0° la barra es
        horizontal y k global = k local. Con θ = 90°, la rigidez axial EA/L pasa a la dirección Y.
      </Explain>
      <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-3">
          <svg viewBox={`0 0 ${size} ${size}`} className="h-56 w-56" role="img" aria-label={`Barra a ${formatNumber(angle, 1)} grados`}>
            <line x1={10} y1={o} x2={size - 10} y2={o} className="stroke-muted-foreground" strokeWidth={1} />
            <line x1={o} y1={size - 10} x2={o} y2={10} className="stroke-muted-foreground" strokeWidth={1} />
            <text x={size - 14} y={o - 6} fontSize={12} className="fill-muted-foreground">
              X
            </text>
            <text x={o - 16} y={16} fontSize={12} className="fill-muted-foreground">
              Y
            </text>
            <line x1={o} y1={o} x2={tip.x} y2={tip.y} stroke="#2563eb" strokeWidth={7} strokeLinecap="round" />
            <path d={`M ${o + 30} ${o} A 30 30 0 ${angle % 360 > 180 || (angle < 0 && angle > -180) ? 1 : 0} ${angle >= 0 ? 0 : 1} ${o + 30 * c} ${o - 30 * s}`} fill="none" stroke="#f59e0b" strokeWidth={2} />
            <Arrow from={{ x: o, y: o }} to={{ x: o + 60 * c, y: o - 60 * s }} color="#111827" width={2} />
            <Arrow from={{ x: o, y: o }} to={{ x: o - 60 * s, y: o - 60 * c }} color="#111827" width={2} />
            <text x={o + 96 * c + 12 * s} y={o - 96 * s + 12 * c + 4} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-foreground">
              x&apos;
            </text>
            <text x={o - 76 * s} y={o - 76 * c + 4} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-foreground">
              y&apos;
            </text>
            <text x={o + 40} y={o + 18} fontSize={12} className="fill-amber-600">
              θ = {formatNumber(angle, 1)}°
            </text>
          </svg>
          <div className="flex w-full items-center gap-3">
            <Slider min={-180} max={180} step={1} value={[Math.round(angle)]} onValueChange={([v]) => setAngle(v)} aria-label="Ángulo de la barra" />
          </div>
          <div className="flex gap-2">
            {[0, 30, 45, 90].map((a) => (
              <Button key={a} variant="outline" size="sm" className="h-9" onClick={() => setAngle(a)}>
                {a}°
              </Button>
            ))}
            <Button variant="ghost" size="sm" className="h-9 gap-1" onClick={() => setAngle(realAngle)} title="Volver al ángulo real">
              <RotateCcw className="h-4 w-4" /> real
            </Button>
          </div>
          <div className="font-mono text-xs">
            cos θ = {formatNumber(c, 4)} · sen θ = {formatNumber(s, 4)}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <MatrixGrid caption="T(θ)" matrix={m.T} rowLabels={localLabels(data.dofPerNode)} colLabels={globalLabels(data.dofPerNode)} compact
            cellStyle={(i, j) => (trig[i][j] ? { background: tint("#f59e0b", 0.2) } : undefined)} />
          <MatrixGrid caption="k global(θ) = Tᵀ · k · T" matrix={m.kGlobal} rowLabels={globalLabels(data.dofPerNode)} colLabels={globalLabels(data.dofPerNode)} compact />
        </div>
      </div>
    </div>
  );
}

// --- 4. Ensamblaje ------------------------------------------------------------------

function AssemblyView({ data }: { data: IProcedureData }) {
  const steps = data.history.length - 1;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (step >= steps) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => Math.min(s + 1, steps)), 1400);
    return () => clearTimeout(t);
  }, [playing, step, steps]);

  const element = step > 0 ? data.elements[step - 1] : null;
  const color = step > 0 ? elementColor(step - 1) : "#64748b";
  const own = new Set(element?.dofs ?? []);
  const K = data.history[step] ?? data.K;
  // color de cada celda: el último elemento que la tocó hasta este paso
  const owner = useMemo(() => {
    const n = data.K.length;
    const grid: number[][] = Array.from({ length: n }, () => Array(n).fill(-1));
    data.elements.slice(0, step).forEach((e, k) => {
      for (const r of e.dofs) for (const c of e.dofs) grid[r][c] = k;
    });
    return grid;
  }, [data, step]);
  const bounds = useMemo(() => paddedBounds(data), [data]);
  const assembled = new Set(data.elements.slice(0, step).map((e) => e.memberId));

  return (
    <div className="flex flex-col gap-4">
      <Explain>
        {step === 0 ? (
          <>K empieza llena de ceros. En cada paso se suma la k global de una barra en las filas y columnas de sus GDL.</>
        ) : (
          <>
            Paso {step} de {steps}: se suma la barra <b style={{ color }}>{element?.name}</b> en los GDL{" "}
            <b>{element?.dofs.map((d) => data.dofs[d]?.user).join(", ")}</b>. Las celdas compartidas con barras anteriores se suman.
          </>
        )}
      </Explain>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => setStep(0)} aria-label="Ir al inicio">
          <SkipBack className="h-5 w-5" />
        </Button>
        <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => setStep((s) => Math.max(s - 1, 0))} aria-label="Paso anterior">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <Button className="h-11 gap-2 px-5" onClick={() => (step >= steps ? (setStep(0), setPlaying(true)) : setPlaying((p) => !p))}>
          {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          {playing ? "Pausa" : "Reproducir"}
        </Button>
        <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => setStep((s) => Math.min(s + 1, steps))} aria-label="Paso siguiente">
          <ChevronRight className="h-5 w-5" />
        </Button>
        <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => setStep(steps)} aria-label="Ir al final">
          <SkipForward className="h-5 w-5" />
        </Button>
        <div className="flex min-w-[160px] flex-1 items-center gap-2">
          <Slider min={0} max={steps} step={1} value={[step]} onValueChange={([v]) => setStep(v)} aria-label="Paso del ensamblaje" />
          <span className="w-14 text-right font-mono text-xs">
            {step}/{steps}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <StructureViewport bounds={bounds} insets={{ top: 44 }} className="h-[32vh] min-h-[220px]" ariaLabel="Barras ensambladas">
            <ModelLayer model={data.model} options={{ muted: true, showNodeNames: true, showLoads: false }} />
            <AssembledLayer data={data} assembled={assembled} current={element?.memberId} />
          </StructureViewport>
          {element && (
            <MatrixGrid
              caption={<>k global de {element.name}</>}
              matrix={element.kGlobal}
              rowLabels={element.dofs.map((d) => data.dofs[d]?.user)}
              colLabels={element.dofs.map((d) => data.dofs[d]?.user)}
              cellStyle={() => ({ background: tint(color, 0.2) })}
              compact
            />
          )}
        </div>
        <MatrixGrid
          key={step}
          caption={step === steps ? "K de la estructura (completa)" : `K después del paso ${step}`}
          matrix={K}
          rowLabels={data.dofs.map((d) => d.user)}
          colLabels={data.dofs.map((d) => d.user)}
          cellStyle={(i, j): ICellStyle | undefined => {
            if (own.has(i) && own.has(j)) return { background: tint(color, 0.4), pulse: true };
            const o = owner[i][j];
            return o >= 0 ? { background: tint(elementColor(o), 0.12) } : undefined;
          }}
          rowStyle={(i) => (own.has(i) ? { background: tint(color, 0.45) } : undefined)}
          colStyle={(j) => (own.has(j) ? { background: tint(color, 0.45) } : undefined)}
        />
      </div>
    </div>
  );
}

function AssembledLayer({ data, assembled, current }: { data: IProcedureData; assembled: Set<string>; current?: string }) {
  const { toScreen } = useViewport();
  const nodes = nodeMap(data.model);
  return (
    <g>
      {data.elements.map((e, k) => {
        if (!assembled.has(e.memberId)) return null;
        const m = data.model.members.find((mm) => mm.id === e.memberId);
        const g = m && memberGeometry(m, nodes);
        if (!g) return null;
        const a = toScreen(g.i.x, g.i.y);
        const b = toScreen(g.j.x, g.j.y);
        return (
          <line
            key={e.memberId}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={elementColor(k)}
            strokeWidth={e.memberId === current ? 7 : 4}
            strokeLinecap="round"
            opacity={e.memberId === current ? 1 : 0.6}
          />
        );
      })}
    </g>
  );
}

// --- 5. Partición -------------------------------------------------------------------

function PartitionView({ data }: { data: IProcedureData }) {
  const isR = (i: number) => data.dofs[i]?.restricted;
  const color = (i: number, j: number) => {
    const ri = isR(i);
    const rj = isR(j);
    if (!ri && !rj) return "#2563eb";
    if (ri && rj) return "#ea580c";
    return "#7c3aed";
  };
  const nu = data.dofs.filter((d) => !d.restricted).length;
  const nr = data.dofs.length - nu;
  return (
    <div className="flex flex-col gap-4">
      <Explain>
        Ordenando primero {data.restrictedFirst ? "los restringidos" : "los libres"}, K se divide en cuatro bloques:{" "}
        <b style={{ color: "#2563eb" }}>Kuu</b> ({nu}×{nu}) relaciona los GDL libres entre sí,{" "}
        <b style={{ color: "#7c3aed" }}>Kur y Kru</b> los acoplan con los restringidos y <b style={{ color: "#ea580c" }}>Krr</b> ({nr}×{nr})
        los restringidos entre sí. Primero se resuelven los desplazamientos libres: Uu = Kuu⁻¹ · (Fu − FEMu − Kur · Ur). Luego
        las reacciones: Fr = Krr · Ur + Kru · Uu + FEMr.
      </Explain>
      <MatrixGrid
        caption="K particionada"
        matrix={data.K}
        rowLabels={data.dofs.map((d) => d.user)}
        colLabels={data.dofs.map((d) => d.user)}
        cellStyle={(i, j) => ({ background: tint(color(i, j), 0.16) })}
        rowStyle={(i) => ({ background: tint(isR(i) ? "#ea580c" : "#2563eb", 0.3) })}
        colStyle={(j) => ({ background: tint(isR(j) ? "#ea580c" : "#2563eb", 0.3) })}
      />
      <div className="flex flex-wrap gap-3 text-xs">
        {[
          ["#2563eb", "Kuu: libres–libres"],
          ["#7c3aed", "Kur / Kru: acoplamiento"],
          ["#ea580c", "Krr: restringidos–restringidos"],
        ].map(([c, t]) => (
          <span key={t} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm" style={{ background: tint(c, 0.5) }} />
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
