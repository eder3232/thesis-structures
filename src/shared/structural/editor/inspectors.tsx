"use client";

import { ReactNode, useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { formatNumber, memberGeometry, nodeMap } from "../model/geometry";
import { ISMember, ISModel, ISNode, ModelAction, supportKind, supportPresets } from "../model/types";
import { CommitTextInput, NumberField } from "../ui/commitInput";
import { InspectorPanel } from "../ui/programShell";

type Dispatch = (action: ModelAction | ModelAction[]) => void;

export function Field({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1 text-xs text-muted-foreground", className)}>
      <span>{label}</span>
      {children}
    </label>
  );
}

/** Dibujo pequeño de cada tipo de apoyo para los botones de la paleta. */
function SupportIcon({ kind }: { kind: keyof typeof supportPresets }) {
  const stroke = "currentColor";
  return (
    <svg viewBox="0 0 32 28" className="h-7 w-8" aria-hidden>
      <circle cx={16} cy={7} r={3} fill={stroke} />
      {kind === "fixed" && (
        <>
          <line x1={4} y1={11} x2={28} y2={11} stroke={stroke} strokeWidth={2.5} />
          {[6, 11, 16, 21, 26].map((x) => (
            <line key={x} x1={x} y1={11} x2={x - 4} y2={17} stroke={stroke} strokeWidth={1.2} />
          ))}
        </>
      )}
      {(kind === "pinned" || kind === "rollerY") && (
        <>
          <path d="M16 10 L9 20 L23 20 Z" fill="none" stroke={stroke} strokeWidth={1.8} />
          {kind === "rollerY" && (
            <>
              <circle cx={12} cy={23} r={2} fill="none" stroke={stroke} strokeWidth={1.4} />
              <circle cx={20} cy={23} r={2} fill="none" stroke={stroke} strokeWidth={1.4} />
            </>
          )}
          {kind === "pinned" && <line x1={6} y1={21} x2={26} y2={21} stroke={stroke} strokeWidth={1.4} />}
        </>
      )}
      {kind === "rollerX" && (
        <>
          <path d="M19 7 L28 1 L28 13 Z" fill="none" stroke={stroke} strokeWidth={1.8} />
          <line x1={30} y1={0} x2={30} y2={14} stroke={stroke} strokeWidth={1.4} />
        </>
      )}
      {kind === "free" && <circle cx={16} cy={7} r={6} fill="none" stroke={stroke} strokeWidth={1} strokeDasharray="2 2" />}
    </svg>
  );
}

export function NodeInspector({
  node,
  model,
  dispatch,
  onClose,
  children,
}: {
  node: ISNode;
  model: ISModel;
  dispatch: Dispatch;
  onClose: () => void;
  /** Secciones extra del programa (cargas, resortes…). */
  children?: ReactNode;
}) {
  const kind = supportKind(node.restraints, model.dofPerNode);
  const [nameError, setNameError] = useState<string | null>(null);
  const presets = (Object.keys(supportPresets) as (keyof typeof supportPresets)[]).filter(
    (k) => model.dofPerNode === 3 || k !== "fixed",
  );
  const connected = model.members.filter((m) => m.from === node.id || m.to === node.id).length;

  return (
    <InspectorPanel open title={`Nudo ${node.name}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2">
          <Field label="Nombre">
            <CommitTextInput
              value={node.name}
              ariaLabel="Nombre del nudo"
              onCommit={(name) => {
                const taken = model.nodes.some((n) => n.id !== node.id && n.name === name);
                setNameError(taken ? `Ya existe un nudo llamado ${name}.` : null);
                if (!taken) dispatch({ type: "updateNode", id: node.id, name });
              }}
            />
          </Field>
          <Field label="x">
            <NumberField value={node.x} ariaLabel="Coordenada x" onCommit={(x) => dispatch({ type: "moveNode", id: node.id, x, y: node.y })} />
          </Field>
          <Field label="y">
            <NumberField value={node.y} ariaLabel="Coordenada y" onCommit={(y) => dispatch({ type: "moveNode", id: node.id, x: node.x, y })} />
          </Field>
        </div>
        {nameError && <span className="-mt-2 text-xs text-destructive">{nameError}</span>}

        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted-foreground">Apoyo</span>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-3">
            {presets.map((k) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() => dispatch({ type: "setRestraints", id: node.id, restraints: supportPresets[k].restraints })}
                className={cn(
                  "flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-md border px-1 py-1.5 text-[11px] leading-tight transition-colors",
                  kind === k ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent",
                )}
              >
                <SupportIcon kind={k} />
                {supportPresets[k].label}
              </button>
            ))}
          </div>
          {kind === "other" && <span className="text-xs text-amber-600">Restricción personalizada (edítala en la tabla).</span>}
        </div>

        {children}

        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <span className="text-xs text-muted-foreground">
            {connected === 0 ? "Nudo suelto" : `${connected} barra${connected > 1 ? "s" : ""} conectada${connected > 1 ? "s" : ""}`}
          </span>
          <Button variant="destructive" size="sm" className="h-10 gap-2" onClick={() => dispatch({ type: "deleteNode", id: node.id })}>
            <Trash2 className="h-4 w-4" /> Borrar nudo
          </Button>
        </div>
      </div>
    </InspectorPanel>
  );
}

export function MemberInspector({
  member,
  model,
  dispatch,
  onClose,
  children,
}: {
  member: ISMember;
  model: ISModel;
  dispatch: Dispatch;
  onClose: () => void;
  children?: ReactNode;
}) {
  const nodes = nodeMap(model);
  const g = memberGeometry(member, nodes);
  const [nameError, setNameError] = useState<string | null>(null);
  const frame = model.dofPerNode === 3;
  const angle = g ? (Math.atan2(g.sin, g.cos) * 180) / Math.PI : 0;

  return (
    <InspectorPanel open title={`Barra ${member.name}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Nombre">
            <CommitTextInput
              value={member.name}
              ariaLabel="Nombre de la barra"
              onCommit={(name) => {
                const taken = model.members.some((m) => m.id !== member.id && m.name === name);
                setNameError(taken ? `Ya existe una barra llamada ${name}.` : null);
                if (!taken) dispatch({ type: "updateMember", id: member.id, name });
              }}
            />
          </Field>
          <div className="flex flex-col justify-end gap-0.5 text-xs text-muted-foreground">
            <span>
              {g?.i.name ?? "?"} → {g?.j.name ?? "?"}
            </span>
            <span className="font-mono">
              L = {formatNumber(g?.length ?? 0, 4)} · {formatNumber(angle, 2)}°
            </span>
          </div>
        </div>
        {nameError && <span className="-mt-2 text-xs text-destructive">{nameError}</span>}

        <div className={cn("grid gap-2", frame ? "grid-cols-3" : "grid-cols-2")}>
          <Field label="E">
            <NumberField value={member.E} ariaLabel="Módulo de elasticidad" onCommit={(E) => dispatch({ type: "updateMember", id: member.id, E })} />
          </Field>
          <Field label="A">
            <NumberField value={member.A} ariaLabel="Área" onCommit={(A) => dispatch({ type: "updateMember", id: member.id, A })} />
          </Field>
          {frame && (
            <Field label="I">
              <NumberField value={member.I} ariaLabel="Inercia" onCommit={(I) => dispatch({ type: "updateMember", id: member.id, I })} />
            </Field>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-10 w-fit"
          onClick={() =>
            dispatch({
              type: "updateMembers",
              ids: model.members.map((m) => m.id),
              E: member.E,
              A: member.A,
              ...(frame ? { I: member.I } : {}),
            })
          }
        >
          Usar estas propiedades en todas las barras
        </Button>

        {children}

        <div className="flex justify-end border-t pt-3">
          <Button variant="destructive" size="sm" className="h-10 gap-2" onClick={() => dispatch({ type: "deleteMember", id: member.id })}>
            <Trash2 className="h-4 w-4" /> Borrar barra
          </Button>
        </div>
      </div>
    </InspectorPanel>
  );
}
