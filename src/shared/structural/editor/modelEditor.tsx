"use client";

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAtomValue, useSetAtom, useStore } from "jotai";
import { v4 as uuidv4 } from "uuid";
import { Eraser, MousePointer2, Redo2, Spline, Undo2, CircleDot } from "lucide-react";

import { cn } from "@/lib/utils";

import { IProgramAdapter } from "../model/adapter";
import { formatNumber, memberGeometry, modelBounds, nodeMap, pointToSegment } from "../model/geometry";
import { ISModel, ModelAction } from "../model/types";
import { ModelLayer } from "../layers/modelLayers";
import { Label } from "../layers/primitives";
import { IInteractionContext, IPoint, StructureViewport, useViewport } from "../viewport/viewport";
import { historyFor } from "./history";
import { ISnap, clean, snapPoint, splitMemberActions } from "./snapping";
import { NodeInspector, MemberInspector } from "./inspectors";
import { MemberLoadsEditor, NodeLoadsEditor } from "./loadEditors";
import { modelIssues } from "./issues";

export type EditorTool = "select" | "node" | "member" | "erase";
export type Selection = { kind: "node" | "member"; id: string } | null;

const TOOLS: { id: EditorTool; label: string; key: string; icon: ReactNode; hint: string }[] = [
  { id: "select", label: "Seleccionar", key: "v", icon: <MousePointer2 className="h-5 w-5" />, hint: "Toca un nudo o una barra para editarlo. Arrastra un nudo para moverlo." },
  { id: "node", label: "Nudo", key: "n", icon: <CircleDot className="h-5 w-5" />, hint: "Toca para crear un nudo. Sobre una barra, la parte en dos." },
  { id: "member", label: "Barra", key: "b", icon: <Spline className="h-5 w-5" />, hint: "Arrastra de un punto a otro, o toca el inicio y luego el final (encadena barras; toca el mismo punto para terminar)." },
  { id: "erase", label: "Borrar", key: "e", icon: <Eraser className="h-5 w-5" />, hint: "Toca un nudo o una barra para borrarlo." },
];

const HIT_PX = 22;

interface IDraft {
  start: ISnap;
  end: ISnap;
  /** true: se dibuja arrastrando; false: modo de dos toques. */
  dragging: boolean;
  /** el gesto actual empezó esta barra (para distinguir el primer toque) */
  fresh: boolean;
}

export function ModelEditor<T>({
  adapter,
  showNodeNames,
  showMemberNames,
  showLoads,
  footer,
}: {
  adapter: IProgramAdapter<T>;
  showNodeNames: boolean;
  showMemberNames: boolean;
  showLoads: boolean;
  footer?: ReactNode;
}) {
  const store = useStore();
  const model = useAtomValue(adapter.modelAtom);
  const history = historyFor(adapter);
  const dispatch = useSetAtom(history.dispatch);
  const checkpoint = useSetAtom(history.checkpoint);
  const apply = useSetAtom(history.apply);
  const undo = useSetAtom(history.undo);
  const redo = useSetAtom(history.redo);
  const rollback = useSetAtom(history.rollback);
  const canUndo = useAtomValue(history.canUndo);
  const canRedo = useAtomValue(history.canRedo);

  const [tool, setTool] = useState<EditorTool>("select");
  const [selection, setSelection] = useState<Selection>(null);
  const [draft, setDraft] = useState<IDraft | null>(null);
  const [hover, setHover] = useState<ISnap | null>(null);
  const [hoverItem, setHoverItem] = useState<string | null>(null);
  const [useGrid, setUseGrid] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const drag = useRef<{ id: string; saved: boolean } | null>(null);

  const freshModel = useCallback(() => store.get(adapter.modelAtom), [store, adapter.modelAtom]);

  // la selección desaparece si el elemento ya no existe (deshacer, borrar desde la tabla)
  useEffect(() => {
    if (!selection) return;
    const exists =
      selection.kind === "node" ? model.nodes.some((n) => n.id === selection.id) : model.members.some((m) => m.id === selection.id);
    if (!exists) setSelection(null);
  }, [model, selection]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(t);
  }, [message]);

  const changeTool = (t: EditorTool) => {
    setTool(t);
    setDraft(null);
    setHover(null);
    if (t !== "select") setSelection(null);
  };

  const hitNode = (m: ISModel, p: IPoint, tol: number) => {
    let best: { id: string; d: number } | null = null;
    for (const n of m.nodes) {
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d <= tol && (!best || d < best.d)) best = { id: n.id, d };
    }
    return best?.id ?? null;
  };
  const hitMember = (m: ISModel, p: IPoint, tol: number) => {
    const nodes = nodeMap(m);
    let best: { id: string; d: number } | null = null;
    for (const mm of m.members) {
      const g = memberGeometry(mm, nodes);
      if (!g) continue;
      const d = pointToSegment(p, g.i, g.j).distance;
      if (d <= tol && (!best || d < best.d)) best = { id: mm.id, d };
    }
    return best?.id ?? null;
  };

  const snap = (p: IPoint, ctx: IInteractionContext, from?: IPoint) =>
    snapPoint(freshModel(), p, { tolerance: ctx.pxToWorld(HIT_PX), gridStep: ctx.gridStep, from, grid: useGrid });

  /** Devuelve el id del nudo en el punto ajustado, creándolo (y partiendo la barra) si hace falta. */
  const resolveNode = (s: ISnap, tol: number): string => {
    const current = freshModel();
    // vuelve a ajustar contra el modelo actual: un paso anterior pudo partir la barra
    const again = snapPoint(current, s.point, { tolerance: tol, gridStep: 1, grid: false });
    if (again.kind === "node" && again.nodeId) return again.nodeId;
    if ((again.kind === "member" || again.kind === "midpoint") && again.memberId && again.t !== undefined) {
      const ids = { node: uuidv4(), first: uuidv4(), second: uuidv4() };
      const actions = splitMemberActions(current, again.memberId, again.t, ids);
      if (actions) {
        for (const a of actions) apply(a);
        return ids.node;
      }
    }
    const id = uuidv4();
    apply({ type: "addNode", x: clean(s.point.x), y: clean(s.point.y), id });
    return id;
  };

  /** Ejecuta varios pasos como una sola entrada de deshacer. */
  const transaction = (steps: () => string | undefined) => {
    checkpoint();
    const error = steps();
    if (error) {
      rollback();
      setMessage(error);
    }
    return error;
  };

  const commitMember = (start: ISnap, end: ISnap, tol: number) => {
    if (Math.hypot(start.point.x - end.point.x, start.point.y - end.point.y) < 1e-9) return undefined;
    let endId = "";
    const error = transaction(() => {
      const a = resolveNode(start, tol);
      const b = resolveNode(end, tol);
      if (a === b) return "La barra necesita dos nudos distintos.";
      const exists = freshModel().members.some((m) => (m.from === a && m.to === b) || (m.from === b && m.to === a));
      if (exists) return "Ya existe una barra entre esos nudos.";
      endId = b;
      apply({ type: "addMember", from: a, to: b, id: uuidv4() });
      return undefined;
    });
    return error ? undefined : endId;
  };

  const deleteSelection = (sel: Selection) => {
    if (!sel) return;
    dispatch(sel.kind === "node" ? { type: "deleteNode", id: sel.id } : { type: "deleteMember", id: sel.id });
    setSelection(null);
  };

  // --- interacción ----------------------------------------------------------
  const interaction = {
    cursor: tool === "select" ? "default" : tool === "erase" ? "not-allowed" : "crosshair",
    onDown: (p: IPoint, _e: React.PointerEvent, ctx: IInteractionContext) => {
      const tol = ctx.pxToWorld(HIT_PX);
      const m = freshModel();
      if (tool === "select") {
        const nodeId = hitNode(m, p, tol);
        if (nodeId) {
          setSelection({ kind: "node", id: nodeId });
          drag.current = { id: nodeId, saved: false };
          return true;
        }
        const memberId = hitMember(m, p, tol * 0.8);
        if (memberId) {
          setSelection({ kind: "member", id: memberId });
          return true;
        }
        return false;
      }
      if (tool === "erase") {
        const nodeId = hitNode(m, p, tol);
        const memberId = nodeId ? null : hitMember(m, p, tol * 0.8);
        if (nodeId) deleteSelection({ kind: "node", id: nodeId });
        else if (memberId) deleteSelection({ kind: "member", id: memberId });
        return !!(nodeId || memberId);
      }
      if (tool === "node") {
        setHover(snap(p, ctx));
        return true;
      }
      // barra
      if (!draft) {
        const s = snap(p, ctx);
        setDraft({ start: s, end: s, dragging: true, fresh: true });
      } else {
        setDraft({ ...draft, end: snap(p, ctx, draft.start.point), fresh: false });
      }
      return true;
    },
    onMove: (p: IPoint, _e: React.PointerEvent, ctx: IInteractionContext) => {
      if (tool === "select" && drag.current) {
        const s = snapPoint(freshModel(), p, {
          tolerance: ctx.pxToWorld(HIT_PX),
          gridStep: ctx.gridStep,
          grid: useGrid,
          ignoreNodeId: drag.current.id,
        });
        // no se fusionan nudos: si cae sobre otro nudo, se usa la cuadrícula
        const target = s.kind === "node" ? { x: Math.round(p.x / ctx.gridStep) * ctx.gridStep, y: Math.round(p.y / ctx.gridStep) * ctx.gridStep } : s.point;
        const node = freshModel().nodes.find((n) => n.id === drag.current!.id);
        if (!node || (Math.abs(node.x - target.x) < 1e-12 && Math.abs(node.y - target.y) < 1e-12)) return;
        if (!drag.current.saved) {
          checkpoint();
          drag.current.saved = true;
        }
        apply({ type: "moveNode", id: node.id, x: clean(target.x), y: clean(target.y) });
        return;
      }
      if (tool === "node") setHover(snap(p, ctx));
      if (tool === "member" && draft) setDraft({ ...draft, end: snap(p, ctx, draft.start.point) });
    },
    onUp: (p: IPoint, _e: React.PointerEvent, ctx: IInteractionContext) => {
      const tol = ctx.pxToWorld(HIT_PX);
      if (tool === "select") {
        drag.current = null;
        return;
      }
      if (tool === "node") {
        const s = snap(p, ctx);
        setHover(null);
        if (s.kind === "node") return;
        transaction(() => {
          resolveNode(s, tol);
          return undefined;
        });
        return;
      }
      if (tool === "member" && draft) {
        const end = snap(p, ctx, draft.start.point);
        const distancePx = Math.hypot(end.point.x - draft.start.point.x, end.point.y - draft.start.point.y) / ctx.pxToWorld(1);
        if (draft.fresh && distancePx < HIT_PX) {
          // primer toque: queda esperando el segundo
          setDraft({ ...draft, end, dragging: false, fresh: false });
          return;
        }
        if (distancePx < HIT_PX) {
          // tocar el mismo punto termina la cadena
          setDraft(null);
          return;
        }
        const endId = commitMember(draft.start, end, tol);
        if (endId && !draft.dragging) {
          const n = freshModel().nodes.find((nn) => nn.id === endId);
          if (n) {
            const s: ISnap = { point: { x: n.x, y: n.y }, kind: "node", nodeId: n.id };
            setDraft({ start: s, end: s, dragging: false, fresh: false });
            return;
          }
        }
        setDraft(null);
      }
    },
    onHover: (p: IPoint | null, ctx: IInteractionContext) => {
      if (!p) {
        setHover(null);
        setHoverItem(null);
        return;
      }
      const tol = ctx.pxToWorld(HIT_PX);
      if (tool === "node") setHover(snap(p, ctx));
      else if (tool === "member") {
        if (draft) setDraft({ ...draft, end: snap(p, ctx, draft.start.point) });
        else setHover(snap(p, ctx));
      } else {
        const m = freshModel();
        setHoverItem(hitNode(m, p, tol) ?? hitMember(m, p, tol * 0.8));
      }
    },
    onTap: () => {
      if (tool === "select") setSelection(null);
    },
    onCancel: () => {
      drag.current = null;
      setDraft(null);
    },
  };

  // --- teclado (PC) ----------------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (mod || e.altKey) return;
      if (e.key === "Escape") {
        setDraft(null);
        setSelection(null);
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selection) {
        e.preventDefault();
        deleteSelection(selection);
        return;
      }
      const t = TOOLS.find((tt) => tt.key === e.key.toLowerCase());
      if (t) changeTool(t.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const bounds = useMemo(() => modelBounds(model.nodes), [model.nodes]);
  // si el modelo se reemplaza (generador, archivo, ejemplo) la vista se vuelve a ajustar
  const [fitKey, setFitKey] = useState(0);
  const previousIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    const ids = new Set(model.nodes.map((n) => n.id));
    const before = previousIds.current;
    const kept = model.nodes.some((n) => before.has(n.id));
    // (dibujar la primera barra en un lienzo vacío crea 2 nudos y no debe mover la vista)
    if (!kept && ids.size > 0 && (before.size > 0 || ids.size > 2)) setFitKey((k) => k + 1);
    previousIds.current = ids;
  }, [model.nodes]);
  const selectedSet = useMemo(() => new Set(selection ? [selection.id] : []), [selection]);
  const issues = useMemo(() => modelIssues(model), [model]);
  const errorSet = useMemo(() => new Set(issues.flatMap((i) => (i.target ? [i.target.id] : []))), [issues]);
  const highlighted = useMemo(() => new Set(hoverItem ? [hoverItem] : []), [hoverItem]);
  const currentTool = TOOLS.find((t) => t.id === tool)!;

  const toolbar = (
    <div className="pointer-events-auto absolute bottom-2 left-1/2 flex -translate-x-1/2 flex-row gap-1 rounded-lg border bg-background/90 p-1 shadow-sm backdrop-blur" role="toolbar" aria-label="Herramientas de edición">
      {TOOLS.map((t) => (
        <button
          key={t.id}
          onClick={() => changeTool(t.id)}
          aria-pressed={tool === t.id}
          title={`${t.label} (${t.key.toUpperCase()})`}
          aria-label={t.label}
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-md transition-colors",
            tool === t.id ? "bg-primary text-primary-foreground" : "hover:bg-accent",
          )}
        >
          {t.icon}
        </button>
      ))}
      <div className="mx-0.5 w-px bg-border" />
      <button onClick={() => undo()} disabled={!canUndo} title="Deshacer (Ctrl+Z)" aria-label="Deshacer" className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-accent disabled:opacity-30">
        <Undo2 className="h-5 w-5" />
      </button>
      <button onClick={() => redo()} disabled={!canRedo} title="Rehacer (Ctrl+Y)" aria-label="Rehacer" className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-accent disabled:opacity-30">
        <Redo2 className="h-5 w-5" />
      </button>
    </div>
  );

  const selectedNode = selection?.kind === "node" ? model.nodes.find((n) => n.id === selection.id) : undefined;
  const selectedMember = selection?.kind === "member" ? model.members.find((m) => m.id === selection.id) : undefined;

  return (
    <div className={cn("grid gap-4", (selectedNode || selectedMember) && "md:grid-cols-[minmax(0,1fr)_340px]")}>
      <div className="flex min-w-0 flex-col gap-2">
        <StructureViewport
          bounds={bounds}
          exportName={`${adapter.key}-modelo`}
          ariaLabel={`Editor gráfico de ${adapter.title}`}
          interaction={interaction}
          insets={{ bottom: 56 }}
          fitKey={fitKey}
          overlay={
            <>
              {toolbar}
              {message && (
                <div role="status" className="pointer-events-none absolute left-1/2 top-14 max-w-[90%] -translate-x-1/2 rounded-md bg-destructive px-3 py-2 text-sm text-destructive-foreground shadow">
                  {message}
                </div>
              )}
            </>
          }
        >
          <ModelLayer
            model={model}
            options={{ showNodeNames, showMemberNames, showLoads, selected: selectedSet, highlighted, errors: errorSet }}
          />
          <EditorOverlay draft={tool === "member" ? draft : null} hover={tool === "node" || (tool === "member" && !draft) ? hover : null} />
        </StructureViewport>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{currentTool.hint}</span>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={useGrid} onChange={(e) => setUseGrid(e.target.checked)} className="h-4 w-4" />
            Ajustar a la cuadrícula
          </label>
        </div>
        {issues.length > 0 && (
          <ul className="flex flex-col gap-1 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-sm" aria-label="Problemas del modelo">
            {issues.map((issue, k) => (
              <li key={k}>
                <button
                  className={cn(
                    "flex w-full items-start gap-2 rounded px-1 py-1 text-left",
                    issue.target ? "hover:bg-destructive/10" : "cursor-default",
                  )}
                  onClick={() => {
                    if (!issue.target) return;
                    changeTool("select");
                    setSelection(issue.target);
                  }}
                >
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", issue.severity === "error" ? "bg-destructive" : "bg-amber-500")} />
                  <span>{issue.message}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {footer}
      </div>

      {selectedNode && (
        <NodeInspector
          key={selectedNode.id}
          node={selectedNode}
          model={model}
          dispatch={(a: ModelAction | ModelAction[]) => {
            dispatch(a);
          }}
          onClose={() => setSelection(null)}
        >
          <NodeLoadsEditor node={selectedNode} model={model} dispatch={(a) => void dispatch(a)} />
        </NodeInspector>
      )}
      {selectedMember && (
        <MemberInspector
          key={selectedMember.id}
          member={selectedMember}
          model={model}
          dispatch={(a: ModelAction | ModelAction[]) => {
            dispatch(a);
          }}
          onClose={() => setSelection(null)}
        >
          <MemberLoadsEditor
            member={selectedMember}
            model={model}
            length={memberGeometry(selectedMember, nodeMap(model))?.length ?? 0}
            dispatch={(a) => void dispatch(a)}
          />
        </MemberInspector>
      )}
    </div>
  );
}

const snapLabels: Record<ISnap["kind"], string> = {
  node: "nudo",
  member: "sobre barra",
  midpoint: "punto medio",
  angle: "ángulo",
  grid: "cuadrícula",
  free: "",
};

/** Barra en construcción, longitud en vivo e indicador del ajuste. */
function EditorOverlay({ draft, hover }: { draft: IDraft | null; hover: ISnap | null }) {
  const { toScreen } = useViewport();
  const marker = (s: ISnap, key: string) => {
    const p = toScreen(s.point.x, s.point.y);
    const color = s.kind === "node" ? "#16a34a" : s.kind === "midpoint" || s.kind === "member" ? "#f59e0b" : "#0ea5e9";
    return (
      <g key={key} pointerEvents="none">
        {s.kind === "midpoint" ? (
          <rect x={p.x - 7} y={p.y - 7} width={14} height={14} transform={`rotate(45 ${p.x} ${p.y})`} fill="none" stroke={color} strokeWidth={2} />
        ) : (
          <circle cx={p.x} cy={p.y} r={s.kind === "node" ? 11 : 7} fill="none" stroke={color} strokeWidth={2} />
        )}
        {snapLabels[s.kind] && (
          <Label x={p.x + 12} y={p.y + 20} anchor="start" size={10} className="fill-muted-foreground">
            {snapLabels[s.kind]}
          </Label>
        )}
      </g>
    );
  };

  if (draft) {
    const a = toScreen(draft.start.point.x, draft.start.point.y);
    const b = toScreen(draft.end.point.x, draft.end.point.y);
    const dx = draft.end.point.x - draft.start.point.x;
    const dy = draft.end.point.y - draft.start.point.y;
    const L = Math.hypot(dx, dy);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    return (
      <g pointerEvents="none">
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0ea5e9" strokeWidth={3} strokeDasharray="8 5" />
        <circle cx={a.x} cy={a.y} r={5} fill="#0ea5e9" />
        {marker(draft.end, "end")}
        {L > 0 && (
          <Label x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 12} size={12} weight={600} className="fill-sky-700 dark:fill-sky-300">
            {`L = ${formatNumber(L, 3)} · ${formatNumber(angle, 1)}°`}
          </Label>
        )}
      </g>
    );
  }
  return hover ? marker(hover, "hover") : null;
}
