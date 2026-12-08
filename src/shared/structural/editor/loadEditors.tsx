"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { formatNumber } from "../model/geometry";
import {
  ISMember,
  ISMemberLoad,
  ISModel,
  ISNode,
  MemberLoadType,
  ModelAction,
  acceptsMemberLoads,
  nodeComponentsOf,
} from "../model/types";
import { NumberField } from "../ui/commitInput";
import { Field } from "./inspectors";

type Dispatch = (action: ModelAction | ModelAction[]) => void;

const componentLabel = { fx: "Fx", fy: "Fy", mz: "Mz" } as const;
const restraintOf = { fx: "x", fy: "y", mz: "z" } as const;

/** Cargas en un nudo, en ejes globales, una fila por categoría. */
export function NodeLoadsEditor({ node, model, dispatch }: { node: ISNode; model: ISModel; dispatch: Dispatch }) {
  const categories = model.categories.filter((c) => nodeComponentsOf(c, model.dofPerNode).length > 0);
  if (categories.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs text-muted-foreground">Cargas en el nudo (ejes globales; Mz antihorario)</span>
      {categories.map((c) => {
        const current = model.nodeLoads.find((l) => l.nodeId === node.id && l.category === c.id) ?? { fx: 0, fy: 0, mz: 0 };
        const components = nodeComponentsOf(c, model.dofPerNode);
        return (
          <div key={c.id} className="grid grid-cols-[80px_repeat(3,minmax(0,1fr))] items-end gap-2">
            <span className="flex items-center gap-1.5 pb-2.5 text-xs">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
              {c.label}
            </span>
            {components.map((k) => {
              const restrained = node.restraints[restraintOf[k]];
              return (
                <Field key={k} label={componentLabel[k]}>
                  <NumberField
                    value={current[k]}
                    disabled={restrained}
                    ariaLabel={`${componentLabel[k]} ${c.label}`}
                    onCommit={(v) => dispatch({ type: "setNodeLoad", id: node.id, category: c.id, ...current, [k]: v })}
                  />
                </Field>
              );
            })}
          </div>
        );
      })}
      {(node.restraints.x || node.restraints.y || node.restraints.z) && (
        <span className="text-[11px] text-muted-foreground">Las direcciones restringidas no llevan carga: allí actúa la reacción.</span>
      )}
    </div>
  );
}

const loadTypes: { id: MemberLoadType; label: string }[] = [
  { id: "uniform", label: "Uniforme" },
  { id: "point", label: "Puntual" },
  { id: "partial", label: "Parcial" },
  { id: "moment", label: "Momento" },
];

type Load = Omit<ISMemberLoad, "memberId" | "category">;

/** Cargas en una barra (ejes locales) por categoría: agregar, editar y quitar. */
export function MemberLoadsEditor({
  member,
  model,
  length,
  dispatch,
}: {
  member: ISMember;
  model: ISModel;
  length: number;
  dispatch: Dispatch;
}) {
  const categories = model.categories.filter((c) => acceptsMemberLoads(c, model.dofPerNode));
  const [categoryId, setCategoryId] = useState(categories[0]?.id);
  if (categories.length === 0 || !categoryId) return null;

  const loads: Load[] = model.memberLoads
    .filter((l) => l.memberId === member.id && l.category === categoryId)
    .map(({ type, value, a, b }) => ({ type, value, a, b }));
  const save = (next: Load[]) => dispatch({ type: "setMemberLoads", id: member.id, category: categoryId, loads: next });
  const change = (k: number, patch: Partial<Load>) => save(loads.map((l, i) => (i === k ? { ...l, ...patch } : l)));
  const add = (type: MemberLoadType) => {
    const half = Number((length / 2).toPrecision(6));
    const base: Load =
      type === "uniform"
        ? { type, value: 1 }
        : type === "partial"
          ? { type, value: 1, a: 0, b: half }
          : { type, value: 1, a: half };
    save([...loads, base]);
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs text-muted-foreground">
        Cargas en la barra (ejes locales: positivas hacia −y local, es decir, hacia abajo si la barra va de izquierda a
        derecha; momento positivo horario; a y b medidos desde {`i`}).
      </span>
      {categories.length > 1 && (
        <div className="flex gap-2" role="group" aria-label="Categoría de carga">
          {categories.map((c) => (
            <button
              key={c.id}
              aria-pressed={c.id === categoryId}
              onClick={() => setCategoryId(c.id)}
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs",
                c.id === categoryId ? "border-primary bg-primary/10" : "hover:bg-accent",
              )}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
              {c.label}
            </button>
          ))}
        </div>
      )}

      {loads.length === 0 && <span className="text-xs text-muted-foreground">Sin cargas en esta categoría.</span>}
      {loads.map((l, k) => (
        <div key={k} className="grid grid-cols-[minmax(0,1.7fr)_repeat(3,minmax(0,1fr))_40px] items-end gap-1.5">
          <Field label="Tipo">
            <select
              value={l.type}
              aria-label="Tipo de carga"
              onChange={(e) => {
                const type = e.target.value as MemberLoadType;
                change(k, {
                  type,
                  a: type === "uniform" ? undefined : l.a ?? 0,
                  b: type === "partial" ? l.b ?? length : undefined,
                });
              }}
              className="h-10 w-full rounded-md border bg-background px-1 text-xs"
            >
              {loadTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={l.type === "moment" ? "M" : l.type === "point" ? "P" : "w"}>
            <NumberField value={l.value} ariaLabel="Valor de la carga" onCommit={(value) => change(k, { value })} />
          </Field>
          {l.type !== "uniform" ? (
            <Field label="a">
              <NumberField value={l.a ?? 0} ariaLabel="Posición a" onCommit={(a) => change(k, { a: Math.min(Math.max(a, 0), length) })} />
            </Field>
          ) : (
            <span />
          )}
          {l.type === "partial" ? (
            <Field label="b">
              <NumberField value={l.b ?? length} ariaLabel="Posición b" onCommit={(b) => change(k, { b: Math.min(Math.max(b, 0), length) })} />
            </Field>
          ) : (
            <span />
          )}
          <Button variant="ghost" size="icon" className="h-10 w-10" aria-label="Quitar carga" onClick={() => save(loads.filter((_, i) => i !== k))}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5">
        {loadTypes.map((t) => (
          <Button key={t.id} variant="outline" size="sm" className="h-9 gap-1" onClick={() => add(t.id)}>
            <Plus className="h-3.5 w-3.5" /> {t.label}
          </Button>
        ))}
      </div>
      <span className="text-[11px] text-muted-foreground">L = {formatNumber(length, 4)}</span>
    </div>
  );
}
