"use client";

import { useAtom } from "jotai";

import TypographyH3 from "@/components/typography/typography-h3";
import { ProgramShell } from "@/shared/structural/ui/programShell";

import AreDofDefinedByUser from "./components/areDofDefinedByUser";
import VerticesTable from "./components/verticesTable/verticesTable";
import EdgesTable from "./components/edgesTable/edgesTable";
import VerticesErrors from "./components/errors/verticesErrors";
import EdgesErrors from "./components/errors/edgesErrors";
import AreRestrictedOnTop from "./components/areRestrictedsOnTop";
import Results from "./components/results/results";
import Truss3DViewer from "./components/viewer3d/truss3DViewer";

import { atomGetErrors } from "./store/errors/errors";

const ErrorsList = () => (
  <div className="flex flex-col gap-2">
    <VerticesErrors />
    <EdgesErrors />
  </div>
);

const Armor3D = () => {
  const [errors] = useAtom(atomGetErrors);

  return (
    <ProgramShell
      title="Armaduras 3D"
      description="Armaduras espaciales con cargas en los nudos (z hacia arriba)."
      resultsBadge={
        errors.length > 0 ? <span className="h-2 w-2 rounded-full bg-red-500" aria-label="Hay errores en los datos" /> : null
      }
      model={
        <div className="flex flex-col gap-4">
          {errors.length === 0 && <Truss3DViewer initialView="model" tables={false} />}
          <AreDofDefinedByUser />
          <TypographyH3>Nudos</TypographyH3>
          <VerticesTable />
          <TypographyH3>Barras</TypographyH3>
          <EdgesTable />
          <ErrorsList />
        </div>
      }
      results={errors.length > 0 ? <ErrorsList /> : <Truss3DViewer />}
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

export default Armor3D;
