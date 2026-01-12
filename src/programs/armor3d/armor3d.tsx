"use client";

import { useAtom } from "jotai";

import TypographyH1 from "@/components/typography/typography-h1";
import TypographyH2 from "@/components/typography/typography-h2";
import TypographyH3 from "@/components/typography/typography-h3";

import AreDofDefinedByUser from "./components/areDofDefinedByUser";
import VerticesTable from "./components/verticesTable/verticesTable";
import EdgesTable from "./components/edgesTable/edgesTable";
import VerticesErrors from "./components/errors/verticesErrors";
import EdgesErrors from "./components/errors/edgesErrors";
import AreRestrictedOnTop from "./components/areRestrictedsOnTop";
import Results from "./components/results/results";
import GraphSchema3D from "./components/graphs/graphSchema/graphSchema3D";

import { atomGetErrors } from "./store/errors/errors";
import { atomEffectListener } from "./store/errors/debounce";
import DebounceError from "./components/errors/debounceError";

const Armor3D = () => {
  const [errors] = useAtom(atomGetErrors);

  useAtom(atomEffectListener);
  return (
    <div className="flex flex-col gap-4">
      
      <div>
        errores:
        
        {
          JSON.stringify(errors, null, 2)
        }
      </div>
      <TypographyH1>Armaduras 3D</TypographyH1>
      <p>Ingresa los datos.</p>

      <AreDofDefinedByUser />

      <TypographyH2>Nudos</TypographyH2>

      <VerticesTable />

      <TypographyH3>Barras:</TypographyH3>

      <EdgesTable />

      <div className="flex flex-col gap-4">
        <VerticesErrors />
        <EdgesErrors />
        <DebounceError />
      </div>

      <GraphSchema3D />

      <div className="flex flex-col gap-4">
        <TypographyH2>Resultados: </TypographyH2>

        <AreRestrictedOnTop />

        {errors.length === 0 && <Results />}
      </div>
    </div>
  );
};

export default Armor3D;
