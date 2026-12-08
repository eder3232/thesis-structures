"use client";

import { useAtom } from "jotai";

import TypographyH3 from "@/components/typography/typography-h3";
import TypographyH4 from "@/components/typography/typography-h4";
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
import Graphic2DShear from "./components/graphs/graphShear/graphic2Dshear";
import Graphic2DMoment from "./components/graphs/graphMoment/graphic2Dmoment";
import { atomEffectUpdateFEMs } from "./store/fem/fem";
import { atomGetErrors } from "./store/errors/errors";
import { frameAdapter } from "./adapter/model";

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
          <div className="flex flex-col gap-6">
            <TypographyH4>Diagrama de fuerza cortante:</TypographyH4>
            <Graphic2DShear />
            <TypographyH4>Diagrama de momento flector:</TypographyH4>
            <Graphic2DMoment />
          </div>
        )
      }
      procedure={
        <div className="flex flex-col gap-4">
          <TypographyH3>Método de rigidez paso a paso</TypographyH3>
          <AreRestrictedOnTop />
          {errors.length === 0 ? <Results /> : <ErrorsList />}
        </div>
      }
    />
  );
};

export default Frame2DComponent;
