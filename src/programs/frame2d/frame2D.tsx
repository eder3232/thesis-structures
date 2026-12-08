"use client";

import { useAtom, useAtomValue } from "jotai";

import TypographyH3 from "@/components/typography/typography-h3";
import { ResultsWorkspace } from "@/shared/structural/results/resultsWorkspace";
import { ProcedureExplorer } from "@/shared/structural/process/procedureExplorer";
import { ProgramShell } from "@/shared/structural/ui/programShell";
import { ModelWorkspace } from "@/shared/structural/editor/modelWorkspace";

import AreDofDefinedByUser from "./components/areDofDefinedByUser";
import VerticesTable from "./components/verticesTable/verticesTable";
import EdgesTable from "./components/edgesTable/edgesTable";
import VerticesErrors from "./components/errors/verticesErrors";
import EdgesErrors from "./components/errors/edgesErrors";
import FEMErrors from "./components/errors/femErrors";
import AreRestrictedOnTop from "./components/areRestrictedsOnTop";
import Results from "./components/results/results";
import ChangePropertiesForAllEdges from "./components/edgesTable/changePropertiesForAllEdges";
import { atomEffectUpdateFEMs } from "./store/fem/fem";
import { atomGetErrors } from "./store/errors/errors";
import { frameAdapter, atomModelView } from "./adapter/model";
import { atomProcedureData } from "./adapter/procedure";
import { atomFrameResults } from "./adapter/results";

const Explorer = () => {
  const data = useAtomValue(atomProcedureData);
  return data ? <ProcedureExplorer data={data} /> : null;
};

const ErrorsList = () => (
  <div className="flex flex-col gap-2">
    <VerticesErrors />
    <EdgesErrors />
    <FEMErrors />
  </div>
);

const Frame2DComponent = () => {
  useAtom(atomEffectUpdateFEMs);
  const [errors] = useAtom(atomGetErrors);
  const model = useAtomValue(atomModelView);
  const results = useAtomValue(atomFrameResults);

  return (
    <ProgramShell
      title="Pórticos 2D"
      description="Pórticos planos con cargas en nudos y en barras."
      resultsBadge={
        errors.length > 0 ? (
          <span className="h-2 w-2 rounded-full bg-red-500" aria-label="Hay errores en los datos" />
        ) : null
      }
      model={
        <ModelWorkspace
          adapter={frameAdapter}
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
          <ResultsWorkspace model={model} results={results} exportName="porticos-2d" />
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

export default Frame2DComponent;
