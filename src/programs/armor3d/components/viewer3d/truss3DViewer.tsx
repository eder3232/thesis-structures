"use client";

import { useEffect, useMemo, useState } from "react";
import { useAtomValue } from "jotai";
import { useTheme } from "next-themes";
import { Canvas, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import { Maximize } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label as UILabel } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/shared/structural/model/geometry";

import { ITruss3DResults, atomTruss3DResults } from "../../adapter/results3d";

type V3 = [number, number, number];
type View = "model" | "axial" | "deformed" | "reactions";

const VIEWS: { id: View; label: string }[] = [
  { id: "model", label: "Modelo" },
  { id: "axial", label: "Axiales" },
  { id: "deformed", label: "Deformada" },
  { id: "reactions", label: "Reacciones" },
];

const TENSION = "#2563eb";
const COMPRESSION = "#dc2626";
const LOAD = "#e11d48";
const REACTION = "#16a34a";
const SUPPORT = "#ea580c";

/** Ejes de la estructura (z hacia arriba) a ejes de three.js (y hacia arriba). */
const toThree = ([x, y, z]: V3): V3 => [x, z, -y];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];

function Arrow3D({ to, dir, length, color, label }: { to: V3; dir: V3; length: number; color: string; label?: string }) {
  // la flecha llega a `to` (el nudo) desde -dir
  const d = new Vector3(...toThree(dir)).normalize();
  const tip = new Vector3(...toThree(to));
  const head = length * 0.22;
  const start = tip.clone().addScaledVector(d, -length);
  const headBase = tip.clone().addScaledVector(d, -head);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d);
  return (
    <group>
      <Line points={[start.toArray(), headBase.toArray()]} color={color} lineWidth={2.5} />
      <mesh position={tip.clone().addScaledVector(d, -head / 2).toArray()} quaternion={q}>
        <coneGeometry args={[head * 0.38, head, 14]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {label && (
        <Html position={start.toArray()} center style={{ pointerEvents: "none" }} zIndexRange={[10, 0]}>
          <span className="whitespace-nowrap rounded bg-background/85 px-1 text-[11px] font-semibold" style={{ color }}>
            {label}
          </span>
        </Html>
      )}
    </group>
  );
}

function Scene({ r, view, scale, showValues, showNames, dark }: { r: ITruss3DResults; view: View; scale: number; showValues: boolean; showNames: boolean; dark: boolean }) {
  const base = dark ? "#cbd5e1" : "#334155";
  const muted = dark ? "#475569" : "#cbd5e1";
  const arrowLength = r.size * 0.22;
  const nodeRadius = r.size * 0.012;
  const defScale = r.maxDisplacement > 0 ? ((0.12 * r.size) / r.maxDisplacement) * scale : 0;
  const maxLoad = Math.max(1e-12, ...r.nodes.flatMap((n) => n.load.map(Math.abs)));
  const maxReaction = Math.max(1e-12, ...r.nodes.flatMap((n) => n.reaction.map(Math.abs)));

  const axes: V3[] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  return (
    <group>
      {/* barras */}
      {r.bars.map((b) => {
        const deformed = view === "deformed";
        const i = deformed ? add(b.i, b.ui, defScale) : b.i;
        const j = deformed ? add(b.j, b.uj, defScale) : b.j;
        const zero = Math.abs(b.N) <= 1e-9 * Math.max(r.maxAxial, 1);
        const color =
          view === "axial" ? (zero ? "#94a3b8" : b.N > 0 ? TENSION : COMPRESSION) : view === "deformed" ? "#7c3aed" : base;
        const width = view === "axial" && r.maxAxial > 0 ? 1.5 + (6 * Math.abs(b.N)) / r.maxAxial : 2.5;
        const mid = toThree(add(i, add(j, i, -1), 0.5));
        return (
          <group key={b.name}>
            {deformed && <Line points={[toThree(b.i), toThree(b.j)]} color={muted} lineWidth={1.5} dashed dashSize={r.size * 0.02} gapSize={r.size * 0.015} />}
            <Line points={[toThree(i), toThree(j)]} color={color} lineWidth={width} />
            {((view === "axial" && showValues) || (view === "model" && showNames)) && (
              <Html position={mid} center style={{ pointerEvents: "none" }} zIndexRange={[10, 0]}>
                <span className="whitespace-nowrap rounded bg-background/85 px-1 text-[11px] font-medium text-foreground">
                  {view === "axial" ? (zero ? "0" : formatNumber(b.N, 2)) : b.name}
                </span>
              </Html>
            )}
          </group>
        );
      })}

      {/* nudos y apoyos */}
      {r.nodes.map((n) => {
        const p = view === "deformed" ? add(n.position, n.displacement, defScale) : n.position;
        const fixed = n.restrained.some(Boolean);
        return (
          <group key={n.name}>
            <mesh position={toThree(p)}>
              <sphereGeometry args={[nodeRadius * (fixed ? 1.6 : 1), 16, 16]} />
              <meshBasicMaterial color={fixed ? SUPPORT : view === "deformed" ? "#7c3aed" : base} />
            </mesh>
            {fixed && (
              <mesh position={toThree(add(n.position, [0, 0, -nodeRadius * 3.2]))}>
                <coneGeometry args={[nodeRadius * 2.6, nodeRadius * 4, 4]} />
                <meshBasicMaterial color={SUPPORT} transparent opacity={0.7} />
              </mesh>
            )}
            {showNames && (
              <Html position={toThree(add(p, [0, 0, nodeRadius * 4]))} center style={{ pointerEvents: "none" }} zIndexRange={[10, 0]}>
                <span className="whitespace-nowrap text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                  {n.name}
                  {view === "deformed" && showValues && (
                    <span className="ml-1 font-normal text-muted-foreground">({formatNumber(Math.hypot(...n.displacement), 3)})</span>
                  )}
                </span>
              </Html>
            )}
            {/* cargas */}
            {(view === "model" || view === "axial") &&
              n.load.map((v, k) =>
                Math.abs(v) > 0 ? (
                  <Arrow3D
                    key={`l${k}`}
                    to={n.position}
                    dir={axes[k].map((c) => c * Math.sign(v)) as V3}
                    length={arrowLength * (0.5 + (0.5 * Math.abs(v)) / maxLoad)}
                    color={LOAD}
                    label={showValues ? formatNumber(Math.abs(v), 2) : undefined}
                  />
                ) : null,
              )}
            {/* reacciones: la flecha apunta en el sentido de la fuerza que el apoyo ejerce */}
            {view === "reactions" &&
              n.reaction.map((v, k) =>
                n.restrained[k] && Math.abs(v) > 1e-9 * maxReaction ? (
                  <Arrow3D
                    key={`r${k}`}
                    to={n.position}
                    dir={axes[k].map((c) => c * Math.sign(v)) as V3}
                    length={arrowLength * (0.5 + (0.5 * Math.abs(v)) / maxReaction)}
                    color={REACTION}
                    label={showValues ? `${"XYZ"[k]}: ${formatNumber(Math.abs(v), 2)}` : undefined}
                  />
                ) : null,
              )}
          </group>
        );
      })}
    </group>
  );
}

/** Ubica la cámara para que toda la armadura (su esfera envolvente) quepa en el lienzo. */
function FitCamera({ center, radius }: { center: V3; radius: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || size.width === 0) return;
    const vfov = (camera.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (size.width / size.height));
    const dist = (radius * 1.15) / Math.sin(Math.min(vfov, hfov) / 2);
    const dir = new Vector3(0.62, 0.48, 0.62).normalize();
    camera.position.set(center[0] + dir.x * dist, center[1] + dir.y * dist, center[2] + dir.z * dist);
    camera.near = dist / 100;
    camera.far = dist * 100;
    camera.updateProjectionMatrix();
    camera.lookAt(...center);
  }, [camera, size.width, size.height, center, radius]);
  return null;
}

/** Visor 3D de la armadura: modelo, axiales coloreados, deformada y reacciones. */
const Truss3DViewer = ({ initialView = "axial", tables = true }: { initialView?: View; tables?: boolean }) => {
  const r = useAtomValue(atomTruss3DResults);
  const { resolvedTheme } = useTheme();
  const [view, setView] = useState<View>(initialView);
  const [scale, setScale] = useState(1);
  const [showValues, setShowValues] = useState(true);
  const [showNames, setShowNames] = useState(true);
  const [fitKey, setFitKey] = useState(0);

  const camera = useMemo(() => {
    if (r.nodes.length === 0) return { target: [0, 0, 0] as V3, radius: 1 };
    const ps = r.nodes.map((n) => toThree(n.position));
    const lo = [0, 1, 2].map((k) => Math.min(...ps.map((p) => p[k])));
    const hi = [0, 1, 2].map((k) => Math.max(...ps.map((p) => p[k])));
    const c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2) as V3;
    // las flechas de cargas y reacciones sobresalen del modelo
    return { target: c, radius: Math.max(Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, 0.5) + r.size * 0.2 };
  }, [r]);

  if (!r.ok) return <p className="rounded-md border p-3 text-sm text-muted-foreground">{r.message}</p>;
  const floor = Math.min(...r.nodes.map((n) => n.position[2]));
  const dark = resolvedTheme === "dark";

  return (
    <section className="flex flex-col gap-3" aria-label="Visor 3D de la armadura">
      <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Vista">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            aria-pressed={view === v.id}
            onClick={() => setView(v.id)}
            className={cn("h-10 rounded-md text-xs font-medium sm:text-sm", view === v.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="relative h-[60vh] min-h-[320px] overflow-hidden rounded-xl border bg-card">
        <Canvas key={fitKey} camera={{ fov: 40 }} dpr={[1, 2]}>
          <FitCamera center={camera.target} radius={camera.radius} />
          <OrbitControls makeDefault target={camera.target} enableDamping />
          <gridHelper
            args={[Math.ceil(r.size * 2), Math.ceil(r.size * 2), dark ? "#334155" : "#cbd5e1", dark ? "#1e293b" : "#e2e8f0"]}
            position={[camera.target[0], floor, camera.target[2]]}
          />
          <Scene r={r} view={view} scale={scale} showValues={showValues} showNames={showNames} dark={dark} />
        </Canvas>
        <Button
          variant="outline"
          size="icon"
          className="absolute right-2 top-2 h-10 w-10 bg-background/90"
          onClick={() => setFitKey((k) => k + 1)}
          aria-label="Reencuadrar"
          title="Reencuadrar"
        >
          <Maximize className="h-4 w-4" />
        </Button>
        <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-background/80 px-2 py-0.5 text-[11px] text-muted-foreground">
          Arrastra para girar · pellizca o rueda para acercar · dos dedos para mover
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <Switch id="t3d-values" checked={showValues} onCheckedChange={setShowValues} />
          <UILabel htmlFor="t3d-values">Valores</UILabel>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="t3d-names" checked={showNames} onCheckedChange={setShowNames} />
          <UILabel htmlFor="t3d-names">Nombres</UILabel>
        </div>
        {view === "deformed" && (
          <div className="flex min-w-[200px] flex-1 items-center gap-3">
            <span className="text-sm">Escala</span>
            <Slider min={0.2} max={5} step={0.1} value={[scale]} onValueChange={([v]) => setScale(v)} aria-label="Escala de la deformada" />
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {view === "axial" && "Azul: tracción; rojo: compresión. El grosor es proporcional a la fuerza axial."}
        {view === "deformed" && `Desplazamiento máximo: ${formatNumber(r.maxDisplacement, 4)} (dibujado exagerado).`}
        {view === "reactions" && "Flechas verdes: fuerzas que los apoyos ejercen sobre la armadura."}
        {view === "model" && "Rojo: cargas; naranja: apoyos."}
      </p>

      {tables && <SummaryTables r={r} />}
    </section>
  );
};

function SummaryTables({ r }: { r: ITruss3DResults }) {
  return (
    <details className="rounded-lg border">
      <summary className="cursor-pointer select-none px-3 py-2 text-sm font-medium">Tablas de resultados</summary>
      <div className="grid gap-4 border-t p-3 lg:grid-cols-2">
        <div className="overflow-x-auto">
          <table className="w-full text-right font-mono text-xs">
            <caption className="pb-1 text-left font-sans text-sm font-medium">Fuerza axial (+ tracción)</caption>
            <thead>
              <tr className="border-b">
                <th className="px-2 py-1 text-left">Barra</th>
                <th className="px-2 py-1">N</th>
              </tr>
            </thead>
            <tbody>
              {r.bars.map((b) => (
                <tr key={b.name} className="border-b last:border-0">
                  <td className="px-2 py-1 text-left">{b.name}</td>
                  <td className="px-2 py-1" style={{ color: Math.abs(b.N) < 1e-9 ? undefined : b.N > 0 ? TENSION : COMPRESSION }}>
                    {formatNumber(b.N, 4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right font-mono text-xs">
            <caption className="pb-1 text-left font-sans text-sm font-medium">Nudos: desplazamientos y reacciones</caption>
            <thead>
              <tr className="border-b">
                <th className="px-2 py-1 text-left">Nudo</th>
                <th className="px-2 py-1">ux</th>
                <th className="px-2 py-1">uy</th>
                <th className="px-2 py-1">uz</th>
                <th className="px-2 py-1">Rx</th>
                <th className="px-2 py-1">Ry</th>
                <th className="px-2 py-1">Rz</th>
              </tr>
            </thead>
            <tbody>
              {r.nodes.map((n) => (
                <tr key={n.name} className="border-b last:border-0">
                  <td className="px-2 py-1 text-left">{n.name}</td>
                  {n.displacement.map((v, k) => (
                    <td key={k} className="px-2 py-1">
                      {formatNumber(v, 5)}
                    </td>
                  ))}
                  {n.reaction.map((v, k) => (
                    <td key={k} className="px-2 py-1">
                      {n.restrained[k] ? formatNumber(v, 3) : "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </details>
  );
}

export default Truss3DViewer;
