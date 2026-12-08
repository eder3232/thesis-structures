"use client";

import { useAtom, useAtomValue } from "jotai";

import { cn } from "@/lib/utils";
import { describeCombination } from "@/shared/structural/combinations/combinations";

import ResponsePartial from "./responsePartial";

import { atomGetResults } from "../../store/results";
import { atomCombinations, atomProcedureCombination } from "../../store/combinations";
import { seismicCategories } from "../../adapter/model";

/**
 * Procedimiento del método de rigidez para UNA combinación de carga: las matrices de
 * rigidez no cambian entre combinaciones, solo los vectores de fuerzas.
 */
const Results = () => {
  const response = useAtomValue(atomGetResults);
  const combinations = useAtomValue(atomCombinations);
  const [current, setCurrent] = useAtom(atomProcedureCombination);
  const currentResponse = response.cases[response.combinationId];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-sm text-muted-foreground">Combinación que se desarrolla paso a paso:</span>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Combinación de carga">
          {combinations.map((c) => (
            <button
              key={c.id}
              aria-pressed={current?.id === c.id}
              onClick={() => setCurrent(c.id)}
              className={cn(
                "h-10 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm transition-colors",
                current?.id === c.id ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent",
              )}
            >
              <span className="font-medium">{c.name}</span>
              <span className="ml-1 text-xs opacity-70">{describeCombination(c, seismicCategories)}</span>
            </button>
          ))}
        </div>
      </div>

      {response.status !== "preValidationError" &&
        response.status !== "verticesError" &&
        response.status !== "edgesError" &&
        currentResponse && (
          <ResponsePartial
            currentResponse={currentResponse}
            responseStatus={response.status}
            caseAnalysis={response.combinationId}
          />
        )}
    </div>
  );
};

export default Results;
