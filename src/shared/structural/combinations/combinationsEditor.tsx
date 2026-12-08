"use client";

import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";

import { Button } from "@/components/ui/button";

import { ILoadCategory } from "../model/types";
import { CommitTextInput, NumberField } from "../ui/commitInput";
import { ILoadCombination, categoryShort, describeCombination } from "./combinations";

/**
 * Lista editable de combinaciones de carga. Cada combinación es una tarjeta con su
 * nombre y un factor por categoría; sirve igual en el celular que en la PC.
 */
export function CombinationsEditor({
  combinations,
  categories,
  onChange,
  onReset,
}: {
  combinations: ILoadCombination[];
  categories: ILoadCategory[];
  onChange: (next: ILoadCombination[]) => void;
  onReset?: () => void;
}) {
  const update = (id: string, patch: Partial<ILoadCombination>) =>
    onChange(combinations.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const add = () => {
    const factors: Record<string, number> = {};
    for (const c of categories) factors[c.id] = 1;
    onChange([...combinations, { id: uuidv4(), name: `Combinación ${combinations.length + 1}`, factors }]);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {combinations.map((combo) => (
          <div key={combo.id} className="flex flex-col gap-2 rounded-lg border bg-card p-3">
            <div className="flex items-center gap-2">
              <CommitTextInput
                value={combo.name}
                ariaLabel="Nombre de la combinación"
                className="h-9 flex-1 font-medium"
                onCommit={(name) => update(combo.id, { name })}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0"
                aria-label={`Borrar ${combo.name}`}
                disabled={combinations.length <= 1}
                onClick={() => onChange(combinations.filter((c) => c.id !== combo.id))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {categories.map((cat) => (
                <label key={cat.id} className="flex flex-col gap-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ background: cat.color }} />
                    {categoryShort(cat)}
                  </span>
                  <NumberField
                    value={combo.factors[cat.id] ?? 0}
                    ariaLabel={`Factor de ${cat.label} en ${combo.name}`}
                    className="h-9"
                    onCommit={(v) => update(combo.id, { factors: { ...combo.factors, [cat.id]: v } })}
                  />
                </label>
              ))}
            </div>
            <div className="font-mono text-xs text-muted-foreground">{describeCombination(combo, categories)}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="h-9 gap-2" onClick={add}>
          <Plus className="h-4 w-4" /> Agregar combinación
        </Button>
        {onReset && (
          <Button variant="ghost" size="sm" className="h-9 gap-2" onClick={onReset}>
            <RotateCcw className="h-4 w-4" /> Restablecer
          </Button>
        )}
      </div>
    </div>
  );
}
