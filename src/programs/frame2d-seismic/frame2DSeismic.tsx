"use client";

import { useAtom } from "jotai";

import TypographyH1 from "@/components/typography/typography-h1";
import TypographyH2 from "@/components/typography/typography-h2";
import TypographyH3 from "@/components/typography/typography-h3";
import AreDofDefinedByUser from "./components/areDofDefinedByUser";
import VerticesTable from "./components/verticesTable/verticesTable";
import EdgesTable from "./components/edgesTable/edgesTable";
import LoadFactors from "./components/loadFactors";
import ChangePropertiesForAllEdges from "./components/edgesTable/changePropertiesForAllEdges";
import VerticesErrors from "./components/errors/verticesErrors";
import EdgesErrors from "./components/errors/edgesErrors";
import FEMErrors from "./components/errors/femErrors";
import DebounceError from "./components/errors/debounceError";
import Graphic2D from "./components/graphs/graphSchema/graphic2D";
// import { atomEffectUpdateFEMs } from "./store/fem/fem";
import { atomGetErrors } from "./store/errors/errors";
import AreRestrictedOnTop from "./components/areRestrictedsOnTop";
import Results from "./components/results/results";
import { atomEffectListener } from "./store/errors/debounce";

const Frame2DSeismicComponent = () => {
  // useAtom(atomEffectUpdateFEMs);
  const [errors] = useAtom(atomGetErrors);
  useAtom(atomEffectListener);
  return (
    <div className="flex flex-col gap-4">
      <TypographyH1>Porticos 2D Plus</TypographyH1>

      <p>Ingresa los datos:</p>

      <LoadFactors />

      <AreDofDefinedByUser />

      <TypographyH2>Nudos</TypographyH2>

      <VerticesTable />

      <EdgesTable />

      <ChangePropertiesForAllEdges />

      <div className="flex flex-col gap-2">
        <VerticesErrors />

        <EdgesErrors />

        <FEMErrors />

        <DebounceError />
      </div>

      <Graphic2D />

      <div className="flex flex-col gap-4">
        <TypographyH2>Resultados: </TypographyH2>
        <AreRestrictedOnTop />
        {errors.length === 0 && <Results />}
      </div>
    </div>
  );
};

export default Frame2DSeismicComponent;
