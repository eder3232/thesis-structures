"use client";

import { useState } from "react";
import { useAtom } from "jotai";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CombinationsEditor } from "@/shared/structural/combinations/combinationsEditor";

import { atomCombinations, defaultSeismicCombinations } from "../store/combinations";
import { seismicCategories } from "../adapter/model";

/** Botón que despliega el editor de combinaciones de carga. */
const CombinationsPanel = ({ defaultOpen = false }: { defaultOpen?: boolean }) => {
  const [combinations, setCombinations] = useAtom(atomCombinations);
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="outline"
        className="h-10 w-fit gap-2"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <SlidersHorizontal className="h-4 w-4" />
        Combinaciones de carga ({combinations.length})
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>
      {open && (
        <CombinationsEditor
          combinations={combinations}
          categories={seismicCategories}
          onChange={setCombinations}
          onReset={() => setCombinations(defaultSeismicCombinations())}
        />
      )}
    </div>
  );
};

export default CombinationsPanel;
