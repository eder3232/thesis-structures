"use client";

import { useAtom, useAtomValue } from "jotai";

import TypographyH3 from "@/components/typography/typography-h3";
import { ProgramShell } from "@/shared/structural/ui/programShell";
import { ModelWorkspace } from "@/shared/structural/editor/modelWorkspace";
import { ResultsWorkspace } from "@/shared/structural/results/resultsWorkspace";
import { ProcedureExplorer } from "@/shared/structural/process/procedureExplorer";

import AreDofDefinedByUser from "./components/areDofDefinedByUser";
import AreRestrictedOnTop from "./components/areRestrictedsOnTop";
import EdgesTable from "./components/edgesTable/edgesTable";
import EdgesErrors from "./components/errors/edgesErrors";
import VerticesErrors from "./components/errors/verticesErrors";
import Results from "./components/results/results";
import VerticesTable from "./components/verticesTable/verticesTable";
import ChangePropertiesForAllEdges from "./components/edgesTable/changePropertiesForAllEdges";

import { atomGetErrors } from "./store/errors/errors";
import { atomModelView, trussAdapter } from "./adapter/model";
import { atomProcedureData } from "./adapter/procedure";
import { atomTrussResults } from "./adapter/results";

const Explorer = () => {
  const data = useAtomValue(atomProcedureData);
  return data ? <ProcedureExplorer data={data} /> : null;
};

const ErrorsList = () => (
  <div className="flex flex-col gap-2">
    <VerticesErrors />
    <EdgesErrors />
  </div>
);

const Armor2D = () => {
  const [errors] = useAtom(atomGetErrors);
  const model = useAtomValue(atomModelView);
  const results = useAtomValue(atomTrussResults);

  return (
    <ProgramShell
      title="Armaduras 2D"
      description="Armaduras planas con cargas en los nudos."
      resultsBadge={
        errors.length > 0 ? (
          <span className="h-2 w-2 rounded-full bg-red-500" aria-label="Hay errores en los datos" />
        ) : null
      }
      model={
        <ModelWorkspace
          adapter={trussAdapter}
          tables={
            <div className="flex flex-col gap-4">
              <AreDofDefinedByUser />
              <VerticesTable />
              <EdgesTable />
              <ChangePropertiesForAllEdges />
              <ErrorsList />
            </div>
          }
        />
      }
      results={
        errors.length > 0 ? (
          <ErrorsList />
        ) : (
          <ResultsWorkspace model={model} results={results} exportName="armaduras-2d" />
        )
      }
      procedure={
        <div className="flex flex-col gap-4">
          <TypographyH3>Método de rigidez paso a paso</TypographyH3>
          <AreRestrictedOnTop />
          {errors.length === 0 ? (
            <>
              <Explorer />
              <details className="group rounded-lg border bg-card">
                <summary className="cursor-pointer select-none p-4 font-medium">Desarrollo completo con fórmulas</summary>
                <div className="border-t p-4">
                  <Results />
                </div>
              </details>
            </>
          ) : (
            <ErrorsList />
          )}
        </div>
      }
    />
  );
};

export default Armor2D;
