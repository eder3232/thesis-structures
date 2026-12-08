"use client";

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Copy, Pause, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

import { formatNumber, memberGeometry, modelBounds, nodeMap, pointToSegment } from "../model/geometry";
import { ISModel } from "../model/types";
import { ModelLayer } from "../layers/modelLayers";
import { IPoint, StructureViewport } from "../viewport/viewport";
import { DiagramKind, internalForcesAt, sampleMember } from "../diagrams/diagrams";
import { Section } from "../ui/programShell";
import { Toggle } from "../editor/modelWorkspace";
import {
  DeformedLayer,
  ICurvePoint,
  MemberCurveLayer,
  ProbeMarker,
  ReactionsLayer,
  AxialColorLayer,
  diagramStyles,
  maxAbs,
} from "./layers";
import { ICaseResults, ISResults } from "./types";
import { envelopeCurves } from "./envelope";

type View = "deformed" | DiagramKind | "reactions";

const VIEWS: { id: View; label: string; short: string; frameOnly?: boolean }[] = [
  { id: "deformed", label: "Deformada", short: "Def." },
  { id: "N", label: "Axial N", short: "N" },
  { id: "V", label: "Cortante V", short: "V", frameOnly: true },
  { id: "M", label: "Momento M", short: "M", frameOnly: true },
  { id: "reactions", label: "Reacciones", short: "Reac." },
];

export const ENVELOPE_ID = "__envelope__";

export function curvesFor(results: ICaseResults, kind: DiagramKind) {
  const out: Record<string, ICurvePoint[]> = {};
  for (const [id, r] of Object.entries(results.members)) {
    out[id] = sampleMember({ length: r.length, endForces: r.endForces, loads: r.loads }, 48).map((s) => ({
      x: s.x,
      value: s[kind],
    }));
  }
  return out;
}

export function ResultsWorkspace({
  model,
  results,
  exportName,
  caseSelector,
  footer,
}: {
  model: ISModel;
  results: ISResults;
  exportName: string;
  /** Selector propio del programa (por ejemplo, para editar combinaciones). */
  caseSelector?: ReactNode;
  footer?: ReactNode;
}) {
  const frame = results.dofPerNode === 3;
  const views = VIEWS.filter((v) => frame || !v.frameOnly);
  const [view, setView] = useState<View>(frame ? "M" : "N");
  const [caseId, setCaseId] = useState<string>(results.cases[0]?.id ?? "");
  const [scale, setScale] = useState(1);
  const [showValues, setShowValues] = useState(true);
  const [tensionSide, setTensionSide] = useState(true);
  const [probe, setProbe] = useState<{ memberId: string; x: number } | null>(null);

  const hasEnvelope = results.cases.length > 1;
  const isEnvelope = caseId === ENVELOPE_ID;

  useEffect(() => {
    const valid = results.cases.some((c) => c.id === caseId) || (hasEnvelope && isEnvelope);
    if (!valid) setCaseId(results.cases[0]?.id ?? "");
  }, [results.cases, caseId, hasEnvelope, isEnvelope]);

  useEffect(() => {
    if (isEnvelope && (view === "deformed" || view === "reactions")) setView(frame ? "M" : "N");
  }, [isEnvelope, view, frame]);

  const current = results.byCase[caseId];
  const modelBox = useMemo(() => modelBounds(model.nodes), [model.nodes]);
  const size = Math.max(modelBox.maxX - modelBox.minX, modelBox.maxY - modelBox.minY, 1);
  // margen para que los diagramas y sus valores no queden fuera del encuadre
  const bounds = useMemo(() => {
    const m = (frame ? 0.24 : 0.08) * size;
    return { minX: modelBox.minX - m, maxX: modelBox.maxX + m, minY: modelBox.minY - m, maxY: modelBox.maxY + m };
  }, [modelBox, size, frame]);

  const diagram = useMemo(() => {
    if (view === "deformed" || view === "reactions") return null;
    if (isEnvelope) {
      const env = envelopeCurves(results, view);
      return { kind: view, max: env.max, min: env.min };
    }
    if (!current) return null;
    return { kind: view, curves: curvesFor(current, view) };
  }, [view, isEnvelope, current, results]);

  const deformFactor = useMemo(() => {
    if (!current) return 1;
    let maxDisp = 0;
    for (const d of Object.values(current.displacements)) maxDisp = Math.max(maxDisp, Math.abs(d.ux), Math.abs(d.uy));
    return maxDisp > 0 ? ((0.1 * size) / maxDisp) * scale : 1;
  }, [current, size, scale]);

  // animación de la deformada: 0 → 1
  const [phase, setPhase] = useState(1);
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number>();
  useEffect(() => {
    if (!playing) return;
    const start = performance.now();
    const tick = (t: number) => {
      const k = ((t - start) / 1600) % 2;
      setPhase(k <= 1 ? k : 2 - k);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      setPhase(1);
    };
  }, [playing]);

  if (results.status !== "ok" || results.cases.length === 0) {
    return (
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
        {results.message ?? "Corrige los datos del modelo para ver los resultados."}
      </div>
    );
  }

  const pickMember = (p: IPoint, threshold: number) => {
    const nodes = nodeMap(model);
    let best: { memberId: string; x: number; d: number } | null = null;
    for (const m of model.members) {
      const g = memberGeometry(m, nodes);
      if (!g) continue;
      const hit = pointToSegment(p, g.i, g.j);
      if (hit.distance <= threshold && (!best || hit.distance < best.d)) {
        best = { memberId: m.id, x: hit.t * g.length, d: hit.distance };
      }
    }
    return best;
  };

  const probeEnabled = !isEnvelope && view !== "reactions" && !!current;
  // el mayor valor del diagrama ocupa ~18 % del tamaño de la estructura
  const worldPerUnit = diagram
    ? (0.18 * size * scale) / (maxAbs("curves" in diagram ? [diagram.curves!] : [diagram.max!, diagram.min!]) || 1)
    : 1;

  const probeInfo = probe && current?.members[probe.memberId];
  const probeValues = probeInfo
    ? internalForcesAt({ length: probeInfo.length, endForces: probeInfo.endForces, loads: probeInfo.loads }, probe!.x)
    : null;
  const probeMember = probe && model.members.find((m) => m.id === probe.memberId);

  return (
    <div className="flex flex-col gap-4">
      {/* Caso o combinación */}
      <div className="flex flex-col gap-2">
        {caseSelector}
        {results.cases.length > 1 && (
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Caso de carga">
            {results.cases.map((c) => (
              <Chip key={c.id} active={caseId === c.id} onClick={() => setCaseId(c.id)} title={c.detail}>
                <span className="font-medium">{c.label}</span>
                {c.detail && <span className="ml-1 text-xs opacity-70">{c.detail}</span>}
              </Chip>
            ))}
            {hasEnvelope && (
              <Chip active={isEnvelope} onClick={() => setCaseId(ENVELOPE_ID)}>
                <span className="font-medium">Envolvente</span>
              </Chip>
            )}
          </div>
        )}
      </div>

      {/* Tipo de resultado */}
      <div className="grid gap-1 rounded-lg bg-muted p-1" style={{ gridTemplateColumns: `repeat(${views.length}, minmax(0, 1fr))` }}>
        {views.map((v) => {
          const disabled = isEnvelope && (v.id === "deformed" || v.id === "reactions");
          return (
            <button
              key={v.id}
              disabled={disabled}
              onClick={() => setView(v.id)}
              className={cn(
                "h-10 rounded-md px-1 text-xs font-medium transition-colors sm:text-sm",
                view === v.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
                disabled && "opacity-40",
              )}
            >
              <span className="sm:hidden">{v.short}</span>
              <span className="hidden sm:inline">{v.label}</span>
            </button>
          );
        })}
      </div>

      <StructureViewport
        bounds={bounds}
        exportName={`${exportName}-${view}`}
        ariaLabel="Resultados sobre la estructura"
        interaction={
          probeEnabled
            ? {
                cursor: "crosshair",
                onDown: (p) => {
                  const hit = pickMember(p, size * 0.03);
                  if (hit) {
                    setProbe({ memberId: hit.memberId, x: hit.x });
                    return true;
                  }
                  return false;
                },
                onMove: (p) => {
                  const hit = pickMember(p, size * 0.06);
                  if (hit) setProbe({ memberId: hit.memberId, x: hit.x });
                },
                onHover: (p) => {
                  if (!p) return;
                  const hit = pickMember(p, size * 0.02);
                  if (hit) setProbe({ memberId: hit.memberId, x: hit.x });
                },
              }
            : undefined
        }
        overlay={
          probe && probeValues && probeMember ? (
            <div className="pointer-events-none absolute bottom-2 left-2 rounded-md border bg-background/90 px-3 py-2 font-mono text-xs shadow-sm backdrop-blur">
              <div className="mb-1 font-sans font-semibold">
                {probeMember.name} · x = {formatNumber(probe.x, 3)}
              </div>
              <div>N = {formatNumber(probeValues.N, 3)}</div>
              {frame && <div>V = {formatNumber(probeValues.V, 3)}</div>}
              {frame && <div>M = {formatNumber(probeValues.M, 3)}</div>}
            </div>
          ) : null
        }
      >
        <ModelLayer model={model} options={{ showLoads: view === "reactions", muted: true, showNodeNames: true }} />
        {view === "deformed" && current && (
          <DeformedLayer model={model} results={current} factor={deformFactor * phase} showValues={showValues} />
        )}
        {view === "reactions" && current && (
          <ReactionsLayer model={model} results={current} dofPerNode={results.dofPerNode} />
        )}
        {!frame && view === "N" && current && !isEnvelope && (
          <AxialColorLayer model={model} results={current} showValues={showValues} />
        )}
        {diagram && "curves" in diagram && diagram.curves && (frame || isEnvelope) && (
          <MemberCurveLayer
            model={model}
            curves={diagram.curves}
            worldPerUnit={worldPerUnit}
            style={diagramStyles[diagram.kind]}
            flip={diagram.kind === "M" && tensionSide}
            showValues={showValues}
          />
        )}
        {diagram && "max" in diagram && diagram.max && diagram.min && (
          <>
            <MemberCurveLayer
              model={model}
              curves={diagram.max}
              worldPerUnit={worldPerUnit}
              style={diagramStyles[diagram.kind]}
              flip={diagram.kind === "M" && tensionSide}
              showValues={showValues}
              labelFilter={(_, p, role) => role === "max" || (role === "end" && p.value > 0)}
            />
            <MemberCurveLayer
              model={model}
              curves={diagram.min}
              worldPerUnit={worldPerUnit}
              style={{ positive: diagramStyles[diagram.kind].negative, negative: diagramStyles[diagram.kind].negative }}
              flip={diagram.kind === "M" && tensionSide}
              showValues={showValues}
              outlineOnly
              dashed
              labelFilter={(_, p, role) => role === "min" || (role === "end" && p.value < 0)}
            />
          </>
        )}
        {probe && probeEnabled && <ProbeMarker model={model} memberId={probe.memberId} x={probe.x} />}
      </StructureViewport>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        {view !== "reactions" && (frame || view !== "N" || isEnvelope) && (
          <div className="flex min-w-[200px] flex-1 items-center gap-3 sm:max-w-xs">
            <span className="whitespace-nowrap text-muted-foreground">Escala</span>
            <Slider min={0.2} max={4} step={0.1} value={[scale]} onValueChange={([v]) => setScale(v)} aria-label="Escala del gráfico" />
          </div>
        )}
        <Toggle id="values" checked={showValues} onChange={setShowValues} label="Valores" />
        {view === "M" && <Toggle id="tension" checked={tensionSide} onChange={setTensionSide} label="M del lado de la tracción" />}
        {view === "deformed" && (
          <Button variant="outline" size="sm" onClick={() => setPlaying((p) => !p)} className="h-9 gap-2">
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Detener" : "Animar"}
          </Button>
        )}
        {view === "deformed" && <span className="text-xs text-muted-foreground">Amplificada ×{formatNumber(deformFactor, 1)}</span>}
      </div>

      <p className="text-xs text-muted-foreground">
        {view === "M"
          ? "Momento positivo cuando tracciona la fibra inferior de la barra (de i a j)."
          : view === "V"
            ? "Cortante positivo: en la cara izquierda del corte la fuerza va hacia +y local."
            : view === "N"
              ? frame
                ? "Axial positivo en tracción."
                : "Azul: tracción; rojo: compresión. El grosor es proporcional a la fuerza."
              : null}{" "}
        {probeEnabled && "Toca o arrastra sobre una barra para leer N, V y M en ese punto."}
      </p>

      {!isEnvelope && current && <SummaryTables model={model} results={current} dofPerNode={results.dofPerNode} />}
      {footer}
    </div>
  );
}

function Chip({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title?: string;
  children: ReactNode;
}) {
  return (
    <button
      aria-pressed={active}
      title={title}
      onClick={onClick}
      className={cn(
        "h-10 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent",
      )}
    >
      {children}
    </button>
  );
}

function copyRows(rows: (string | number)[][]) {
  const text = rows.map((r) => r.join("\t")).join("\n");
  void navigator.clipboard?.writeText(text);
}

function SummaryTables({ model, results, dofPerNode }: { model: ISModel; results: ICaseResults; dofPerNode: 2 | 3 }) {
  const frame = dofPerNode === 3;
  const nodeName = (id: string) => model.nodes.find((n) => n.id === id)?.name ?? id;

  const reactionRows = model.nodes
    .filter((n) => {
      const r = results.reactions[n.id];
      return r && (r.restrained.x || r.restrained.y || (frame && r.restrained.z));
    })
    .map((n) => {
      const r = results.reactions[n.id];
      return [n.name, r.restrained.x ? r.fx : "—", r.restrained.y ? r.fy : "—", ...(frame ? [r.restrained.z ? r.mz : "—"] : [])];
    });
  const dispRows = model.nodes.map((n) => {
    const d = results.displacements[n.id];
    return [n.name, d?.ux ?? 0, d?.uy ?? 0, ...(frame ? [d?.rz ?? 0] : [])];
  });
  const memberRows = model.members.map((m) => {
    const r = results.members[m.id];
    const f = r?.endForces ?? [0, 0, 0, 0, 0, 0];
    return frame
      ? [m.name, nodeName(m.from), nodeName(m.to), f[0], f[1], f[2], f[3], f[4], f[5]]
      : [m.name, nodeName(m.from), nodeName(m.to), -f[0]];
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <SummaryTable
        title="Reacciones (ejes globales)"
        head={["Nudo", "Fx", "Fy", ...(frame ? ["Mz"] : [])]}
        rows={reactionRows}
      />
      <SummaryTable
        title="Desplazamientos (ejes globales)"
        head={["Nudo", "ux", "uy", ...(frame ? ["θz"] : [])]}
        rows={dispRows}
        digits={6}
      />
      <SummaryTable
        className="lg:col-span-2"
        title={frame ? "Fuerzas en los extremos de barra (ejes locales)" : "Fuerza axial en las barras (+ tracción)"}
        head={frame ? ["Barra", "i", "j", "Ni", "Vi", "Mi", "Nj", "Vj", "Mj"] : ["Barra", "i", "j", "N"]}
        rows={memberRows}
      />
    </div>
  );
}

function SummaryTable({
  title,
  head,
  rows,
  digits = 3,
  className,
}: {
  title: string;
  head: string[];
  rows: (string | number)[][];
  digits?: number;
  className?: string;
}) {
  const fmt = (v: string | number) => (typeof v === "number" ? formatNumber(v, digits) : v);
  return (
    <Section
      className={className}
      title={<span className="text-base">{title}</span>}
      actions={
        <Button variant="ghost" size="sm" className="h-9 gap-2" onClick={() => copyRows([head, ...rows])}>
          <Copy className="h-4 w-4" /> Copiar
        </Button>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-right font-mono text-xs sm:text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              {head.map((h, k) => (
                <th key={h} className={cn("px-2 py-1.5 font-sans font-medium", k === 0 && "sticky left-0 bg-card text-left")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b last:border-0">
                {r.map((c, k) => (
                  <td key={k} className={cn("whitespace-nowrap px-2 py-1.5", k === 0 && "sticky left-0 bg-card text-left font-sans font-medium")}>
                    {fmt(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
