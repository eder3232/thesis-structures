"use client";

import { ReactNode, useState } from "react";
import { useAtomValue } from "jotai";

import { Switch } from "@/components/ui/switch";
import { Label as UILabel } from "@/components/ui/label";

import { IProgramAdapter } from "../model/adapter";
import { modelBounds } from "../model/geometry";
import { ModelLayer } from "../layers/modelLayers";
import { StructureViewport } from "../viewport/viewport";
import { Section } from "../ui/programShell";

/**
 * Pestaña "Modelo": el esquema interactivo arriba y, debajo, las tablas como vista
 * avanzada (sincronizadas con el dibujo porque leen el mismo store).
 */
export function ModelWorkspace<T>({
  adapter,
  tables,
  settings,
}: {
  adapter: IProgramAdapter<T>;
  /** Tablas, avisos y opciones avanzadas del programa. */
  tables: ReactNode;
  /** Opciones del cálculo que conviene ver junto al dibujo (factores, GDL, etc.). */
  settings?: ReactNode;
}) {
  const model = useAtomValue(adapter.modelAtom);
  const [showNames, setShowNames] = useState(true);
  const [showMemberNames, setShowMemberNames] = useState(false);
  const [showLoads, setShowLoads] = useState(true);

  return (
    <div className="flex flex-col gap-4">
      <StructureViewport
        bounds={modelBounds(model.nodes)}
        exportName={`${adapter.key}-modelo`}
        ariaLabel={`Esquema de ${adapter.title}`}
      >
        <ModelLayer
          model={model}
          options={{ showNodeNames: showNames, showMemberNames, showLoads }}
        />
      </StructureViewport>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <Toggle id="names" checked={showNames} onChange={setShowNames} label="Nombres de nudos" />
        <Toggle id="mnames" checked={showMemberNames} onChange={setShowMemberNames} label="Nombres de barras" />
        <Toggle id="loads" checked={showLoads} onChange={setShowLoads} label="Cargas" />
        <Legend categories={model.categories} />
      </div>

      {settings}

      <Section title="Datos en tabla">{tables}</Section>
    </div>
  );
}

export function Toggle({
  id,
  checked,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <UILabel htmlFor={id}>{label}</UILabel>
    </div>
  );
}

export function Legend({ categories }: { categories: { id: string; label: string; color: string }[] }) {
  if (categories.length <= 1) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
      {categories.map((c) => (
        <span key={c.id} className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
          {c.label}
        </span>
      ))}
    </div>
  );
}
