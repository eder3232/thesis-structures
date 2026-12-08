"use client";

import { useRef, useState } from "react";
import { useSetAtom } from "jotai";
import { Download, FilePlus2, FolderOpen, RotateCcw, Wand2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { IProgramAdapter } from "../model/adapter";
import { NumberField } from "../ui/commitInput";
import { historyFor } from "./history";
import { usePersistence } from "./persistence";
import { TrussType, portalFrame, truss } from "./generators";
import { Field } from "./inspectors";

/** Guardar y abrir archivos, volver al ejemplo o empezar en blanco. */
export function FileMenu<T>({ adapter }: { adapter: IProgramAdapter<T> }) {
  const { restored, saveFile, openFile, loadExample } = usePersistence(adapter);
  const dispatch = useSetAtom(historyFor(adapter).dispatch);
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="h-10 gap-2" onClick={saveFile}>
          <Download className="h-4 w-4" /> Guardar archivo
        </Button>
        <Button variant="outline" size="sm" className="h-10 gap-2" onClick={() => input.current?.click()}>
          <FolderOpen className="h-4 w-4" /> Abrir archivo
        </Button>
        <Button variant="ghost" size="sm" className="h-10 gap-2" onClick={loadExample}>
          <RotateCcw className="h-4 w-4" /> Ejemplo
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-10 gap-2"
          onClick={() => dispatch({ type: "replaceModel", model: { nodes: [], members: [] } })}
        >
          <FilePlus2 className="h-4 w-4" /> Nuevo
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            const error = await openFile(file);
            setMessage(error ?? `Se abrió ${file.name}.`);
          }}
        />
      </div>
      <span className="text-xs text-muted-foreground">
        {message ??
          (restored
            ? "Se recuperó el último modelo guardado en este navegador. Los cambios se guardan solos."
            : "Los cambios se guardan solos en este navegador.")}
      </span>
    </div>
  );
}

type Kind = "portal" | TrussType;

/** Generadores de estructuras típicas. El resultado reemplaza el modelo (se puede deshacer). */
export function GeneratorPanel<T>({ adapter, dofPerNode }: { adapter: IProgramAdapter<T>; dofPerNode: 2 | 3 }) {
  const dispatch = useSetAtom(historyFor(adapter).dispatch);
  const kinds: { id: Kind; label: string }[] =
    dofPerNode === 3
      ? [{ id: "portal", label: "Pórtico" }]
      : [
          { id: "pratt", label: "Pratt" },
          { id: "howe", label: "Howe" },
          { id: "warren", label: "Warren" },
        ];
  const [kind, setKind] = useState<Kind>(kinds[0].id);
  const [bays, setBays] = useState(2);
  const [stories, setStories] = useState(3);
  const [width, setWidth] = useState(dofPerNode === 3 ? 5 : 2);
  const [height, setHeight] = useState(dofPerNode === 3 ? 3 : 2.5);
  const [base, setBase] = useState<"fixed" | "pinned">("fixed");
  const [panels, setPanels] = useState(6);

  const generate = () => {
    const model =
      kind === "portal"
        ? portalFrame({ bays: clampInt(bays), stories: clampInt(stories), bayWidth: width, storyHeight: height, base })
        : truss({ type: kind, panels: clampInt(panels), panelWidth: width, height });
    dispatch({ type: "replaceModel", model });
  };

  return (
    <div className="flex flex-col gap-3">
      {kinds.length > 1 && (
        <div className="flex gap-2" role="group" aria-label="Tipo de estructura">
          {kinds.map((k) => (
            <button
              key={k.id}
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
              className={cn("h-10 rounded-full border px-4 text-sm", kind === k.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}
            >
              {k.label}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {kind === "portal" ? (
          <>
            <Field label="Vanos">
              <NumberField value={bays} onCommit={setBays} ariaLabel="Número de vanos" />
            </Field>
            <Field label="Pisos">
              <NumberField value={stories} onCommit={setStories} ariaLabel="Número de pisos" />
            </Field>
            <Field label="Luz de vano">
              <NumberField value={width} onCommit={setWidth} ariaLabel="Luz de cada vano" />
            </Field>
            <Field label="Altura de piso">
              <NumberField value={height} onCommit={setHeight} ariaLabel="Altura de cada piso" />
            </Field>
          </>
        ) : (
          <>
            <Field label={kind === "warren" ? "Paneles" : "Paneles (par)"}>
              <NumberField value={panels} onCommit={setPanels} ariaLabel="Número de paneles" />
            </Field>
            <Field label="Ancho de panel">
              <NumberField value={width} onCommit={setWidth} ariaLabel="Ancho de cada panel" />
            </Field>
            <Field label="Altura">
              <NumberField value={height} onCommit={setHeight} ariaLabel="Altura de la armadura" />
            </Field>
          </>
        )}
      </div>
      {kind === "portal" && (
        <div className="flex gap-2 text-sm" role="group" aria-label="Apoyo de la base">
          {(["fixed", "pinned"] as const).map((b) => (
            <button
              key={b}
              aria-pressed={base === b}
              onClick={() => setBase(b)}
              className={cn("h-10 rounded-md border px-3", base === b ? "border-primary bg-primary/10" : "hover:bg-accent")}
            >
              Base {b === "fixed" ? "empotrada" : "articulada"}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button className="h-10 gap-2" onClick={generate} disabled={!(width > 0 && height > 0)}>
          <Wand2 className="h-4 w-4" /> Generar
        </Button>
        <span className="text-xs text-muted-foreground">Reemplaza el modelo actual (se puede deshacer).</span>
      </div>
    </div>
  );
}

const clampInt = (v: number) => Math.min(Math.max(Math.round(v), 1), 30);
