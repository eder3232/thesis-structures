"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Download, Maximize, Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { IBounds, niceStep } from "../model/geometry";
import { downloadSvg, downloadSvgAsPng } from "./exportSvg";

/**
 * Visor 2D en SVG con y hacia arriba.
 *
 * Todo se dibuja en coordenadas de PANTALLA (se proyecta con `toScreen`), así los
 * grosores, textos y símbolos tienen tamaño fijo en píxeles con cualquier zoom.
 *
 * Gestos: rueda del mouse = zoom en el cursor; arrastrar con un dedo o el mouse =
 * desplazar (salvo que la herramienta activa consuma el gesto); dos dedos = pellizcar.
 */

export interface IView {
  k: number;
  tx: number;
  ty: number;
}

export interface IPoint {
  x: number;
  y: number;
}

interface IViewportContext {
  view: IView;
  size: { width: number; height: number };
  toScreen: (x: number, y: number) => IPoint;
  toWorld: (sx: number, sy: number) => IPoint;
  /** Paso de la cuadrícula visible, en unidades del modelo. */
  gridStep: number;
  /** Convierte una distancia en píxeles a unidades del modelo. */
  pxToWorld: (px: number) => number;
}

const ViewportContext = createContext<IViewportContext | null>(null);

export function useViewport() {
  const ctx = useContext(ViewportContext);
  if (!ctx) throw new Error("useViewport debe usarse dentro de <StructureViewport>");
  return ctx;
}

/** Datos de la vista que necesitan las herramientas (tolerancias en píxeles, cuadrícula). */
export interface IInteractionContext {
  pxToWorld: (px: number) => number;
  gridStep: number;
}

export interface IViewportInteraction {
  /** Devuelve true si la herramienta toma el gesto (entonces no se desplaza la vista). */
  onDown?: (p: IPoint, e: React.PointerEvent, ctx: IInteractionContext) => boolean;
  onMove?: (p: IPoint, e: React.PointerEvent, ctx: IInteractionContext) => void;
  onUp?: (p: IPoint, e: React.PointerEvent, ctx: IInteractionContext) => void;
  onHover?: (p: IPoint | null, ctx: IInteractionContext) => void;
  /** Toque breve que no tomó la herramienta (no se movió la vista): sirve para deseleccionar. */
  onTap?: (p: IPoint, ctx: IInteractionContext) => void;
  /** Se cancela el gesto de la herramienta (por ejemplo al empezar a pellizcar). */
  onCancel?: () => void;
  cursor?: string;
}

interface IStructureViewportProps {
  bounds: IBounds;
  children?: ReactNode;
  className?: string;
  interaction?: IViewportInteraction;
  showGrid?: boolean;
  /** Cambiar esta clave vuelve a ajustar la vista al modelo. */
  fitKey?: string | number;
  /** Zonas tapadas por controles propios (por ejemplo, la barra de herramientas). */
  insets?: IInsets;
  /** Nombre base para exportar la imagen; si falta no se muestra el botón. */
  exportName?: string;
  /** Contenido extra para la barra de herramientas flotante (arriba a la derecha). */
  toolbar?: ReactNode;
  /** Capa HTML sobre el lienzo (por ejemplo, un cartel con valores). */
  overlay?: ReactNode;
  ariaLabel?: string;
}

const PADDING = 0.14;

/** Márgenes en píxeles que tapan controles flotantes (la vista se ajusta al resto). */
export interface IInsets {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

function fitView(bounds: IBounds, fullWidth: number, fullHeight: number, insets: IInsets = {}): IView {
  const { top = 0, right = 0, bottom = 0, left = 0 } = insets;
  const width = Math.max(fullWidth - left - right, 40);
  const height = Math.max(fullHeight - top - bottom, 40);
  const w = Math.max(bounds.maxX - bounds.minX, 1e-6);
  const h = Math.max(bounds.maxY - bounds.minY, 1e-6);
  const extent = Math.max(w, h, 1);
  const effW = Math.max(w, extent * 0.2);
  const effH = Math.max(h, extent * 0.2);
  const k = Math.min(
    (width * (1 - 2 * PADDING)) / effW,
    (height * (1 - 2 * PADDING)) / effH,
  );
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  return { k, tx: left + width / 2 - cx * k, ty: top + height / 2 + cy * k };
}

export function StructureViewport({
  bounds,
  children,
  className,
  interaction,
  showGrid = true,
  fitKey,
  insets,
  exportName,
  toolbar,
  overlay,
  ariaLabel = "Esquema de la estructura",
}: IStructureViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<IView>({ k: 40, tx: 0, ty: 0 });
  const hasFitted = useRef(false);
  const lastSize = useRef({ width: 0, height: 0 });

  const boundsRef = useRef(bounds);
  boundsRef.current = bounds;

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      // al cambiar el tamaño (abrir el panel lateral, girar el celular) se conserva el centro
      const prev = lastSize.current;
      if (hasFitted.current && prev.width > 0) {
        const dx = (width - prev.width) / 2;
        const dy = (height - prev.height) / 2;
        if (dx || dy) setView((v) => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }));
      }
      lastSize.current = { width, height };
      setSize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const insetsRef = useRef(insets);
  insetsRef.current = insets;

  const fit = useCallback(() => {
    if (size.width === 0 || size.height === 0) return;
    setView(fitView(boundsRef.current, size.width, size.height, insetsRef.current));
  }, [size.width, size.height]);

  useEffect(() => {
    if (size.width === 0) return;
    if (!hasFitted.current) {
      hasFitted.current = true;
      fit();
    }
  }, [size.width, fit]);

  useEffect(() => {
    if (hasFitted.current) fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  const toScreen = useCallback(
    (x: number, y: number) => ({ x: x * view.k + view.tx, y: -y * view.k + view.ty }),
    [view],
  );
  const toWorld = useCallback(
    (sx: number, sy: number) => ({ x: (sx - view.tx) / view.k, y: -(sy - view.ty) / view.k }),
    [view],
  );
  const gridStep = niceStep(32 / view.k);
  const pxToWorld = useCallback((px: number) => px / view.k, [view.k]);

  const ctx = useMemo<IViewportContext>(
    () => ({ view, size, toScreen, toWorld, gridStep, pxToWorld }),
    [view, size, toScreen, toWorld, gridStep, pxToWorld],
  );

  // --- zoom ---------------------------------------------------------------
  const zoomAt = useCallback((factor: number, sx: number, sy: number) => {
    setView((v) => {
      const k = Math.min(Math.max(v.k * factor, 1e-4), 1e7);
      const real = k / v.k;
      return { k, tx: sx - (sx - v.tx) * real, ty: sy - (sy - v.ty) * real };
    });
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // --- gestos -------------------------------------------------------------
  const pointers = useRef(new Map<number, IPoint>());
  const gesture = useRef<
    | { kind: "none" }
    | { kind: "tool" }
    | { kind: "pan"; last: IPoint; start: IPoint }
    | { kind: "pinch"; distance: number; mid: IPoint }
  >({ kind: "none" });

  const local = (e: React.PointerEvent) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const pinchState = () => {
    const [a, b] = Array.from(pointers.current.values());
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  };

  const ictx = (): IInteractionContext => ({ pxToWorld, gridStep });

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);

    if (pointers.current.size === 2) {
      if (gesture.current.kind === "tool") interaction?.onCancel?.();
      gesture.current = { kind: "pinch", ...pinchState() };
      return;
    }
    if (pointers.current.size > 2) return;

    const consumed =
      e.button !== 1 && interaction?.onDown?.(toWorld(p.x, p.y), e, ictx()) === true;
    gesture.current = consumed ? { kind: "tool" } : { kind: "pan", last: p, start: p };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = local(e);
    if (!pointers.current.has(e.pointerId)) {
      if (e.pointerType === "mouse") interaction?.onHover?.(toWorld(p.x, p.y), ictx());
      return;
    }
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (g.kind === "pinch" && pointers.current.size >= 2) {
      const now = pinchState();
      const factor = now.distance / (g.distance || 1);
      setView((v) => {
        const k = Math.min(Math.max(v.k * factor, 1e-4), 1e7);
        const real = k / v.k;
        // mantiene fijo el punto medio y además lo desplaza con los dedos
        const tx = now.mid.x - (g.mid.x - v.tx) * real;
        const ty = now.mid.y - (g.mid.y - v.ty) * real;
        return { k, tx, ty };
      });
      gesture.current = { kind: "pinch", ...now };
    } else if (g.kind === "pan") {
      const dx = p.x - g.last.x;
      const dy = p.y - g.last.y;
      setView((v) => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }));
      gesture.current = { ...g, last: p };
    } else if (g.kind === "tool") {
      interaction?.onMove?.(toWorld(p.x, p.y), e, ictx());
    }
  };

  const endPointer = (e: React.PointerEvent<SVGSVGElement>, cancelled: boolean) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g.kind === "tool") {
      if (cancelled) interaction?.onCancel?.();
      else interaction?.onUp?.(toWorld(p.x, p.y), e, ictx());
      gesture.current = { kind: "none" };
    } else if (g.kind === "pinch") {
      if (pointers.current.size === 1) {
        const [rest] = Array.from(pointers.current.values());
        // el dedo que queda sigue desplazando, pero ya no cuenta como toque
        gesture.current = { kind: "pan", last: rest, start: { x: -1e9, y: -1e9 } };
      } else if (pointers.current.size === 0) gesture.current = { kind: "none" };
    } else if (pointers.current.size === 0) {
      if (g.kind === "pan" && !cancelled && Math.hypot(p.x - g.start.x, p.y - g.start.y) < 6) {
        interaction?.onTap?.(toWorld(p.x, p.y), ictx());
      }
      gesture.current = { kind: "none" };
    }
  };

  const zoomButton = (factor: number) => zoomAt(factor, size.width / 2, size.height / 2);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative h-[60vh] min-h-[320px] w-full overflow-hidden rounded-lg border bg-background",
        className,
      )}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label={ariaLabel}
        width={size.width}
        height={size.height}
        className="block select-none"
        style={{ touchAction: "none", cursor: interaction?.cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, false)}
        onPointerCancel={(e) => endPointer(e, true)}
        onPointerLeave={() => interaction?.onHover?.(null, ictx())}
        onContextMenu={(e) => e.preventDefault()}
      >
        <rect width={size.width} height={size.height} className="fill-background" />
        {size.width > 0 && (
          <ViewportContext.Provider value={ctx}>
            {showGrid && <Grid />}
            {children}
          </ViewportContext.Provider>
        )}
      </svg>

      <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
        <div className="flex gap-1 rounded-md bg-background/80 p-1 shadow-sm backdrop-blur">
          <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => zoomButton(1.25)} aria-label="Acercar">
            <Plus className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => zoomButton(0.8)} aria-label="Alejar">
            <Minus className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-9 w-9" onClick={fit} aria-label="Ajustar a la vista">
            <Maximize className="h-4 w-4" />
          </Button>
          {exportName && (
            <ExportMenu svgRef={svgRef} name={exportName} />
          )}
        </div>
        {toolbar}
      </div>
      {overlay}
    </div>
  );
}

function ExportMenu({ svgRef, name }: { svgRef: React.RefObject<SVGSVGElement>; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button
        size="icon"
        variant="ghost"
        className="h-9 w-9"
        onClick={() => setOpen((o) => !o)}
        aria-label="Exportar imagen"
      >
        <Download className="h-4 w-4" />
      </Button>
      {open && (
        <div className="absolute right-0 top-10 z-20 flex w-28 flex-col rounded-md border bg-popover p-1 text-sm shadow-md">
          <button
            className="rounded px-2 py-1.5 text-left hover:bg-accent"
            onClick={() => {
              if (svgRef.current) downloadSvgAsPng(svgRef.current, `${name}.png`);
              setOpen(false);
            }}
          >
            PNG
          </button>
          <button
            className="rounded px-2 py-1.5 text-left hover:bg-accent"
            onClick={() => {
              if (svgRef.current) downloadSvg(svgRef.current, `${name}.svg`);
              setOpen(false);
            }}
          >
            SVG
          </button>
        </div>
      )}
    </div>
  );
}

function Grid() {
  const { size, toWorld, toScreen, gridStep } = useViewport();
  const topLeft = toWorld(0, 0);
  const bottomRight = toWorld(size.width, size.height);
  const lines: JSX.Element[] = [];
  const startX = Math.floor(topLeft.x / gridStep) * gridStep;
  const startY = Math.floor(bottomRight.y / gridStep) * gridStep;
  const major = gridStep * 5;
  const isMajor = (v: number) => Math.abs(v / major - Math.round(v / major)) < 1e-6;

  for (let x = startX; x <= bottomRight.x; x += gridStep) {
    const sx = toScreen(x, 0).x;
    lines.push(
      <line
        key={`x${x.toFixed(6)}`}
        x1={sx}
        x2={sx}
        y1={0}
        y2={size.height}
        className={isMajor(x) ? "stroke-muted-foreground/25" : "stroke-muted-foreground/10"}
      />,
    );
  }
  for (let y = startY; y <= topLeft.y; y += gridStep) {
    const sy = toScreen(0, y).y;
    lines.push(
      <line
        key={`y${y.toFixed(6)}`}
        x1={0}
        x2={size.width}
        y1={sy}
        y2={sy}
        className={isMajor(y) ? "stroke-muted-foreground/25" : "stroke-muted-foreground/10"}
      />,
    );
  }
  const origin = toScreen(0, 0);
  return (
    <g aria-hidden>
      {lines}
      <line x1={origin.x} x2={origin.x} y1={0} y2={size.height} className="stroke-muted-foreground/40" />
      <line x1={0} x2={size.width} y1={origin.y} y2={origin.y} className="stroke-muted-foreground/40" />
      <text x={8} y={16} className="fill-muted-foreground text-[11px]">
        cuadrícula: {Number(gridStep.toPrecision(3))}
      </text>
    </g>
  );
}
