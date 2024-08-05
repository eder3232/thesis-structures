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
import FEMErrors from "./components/errors/femErrors";
import { atomEffectUpdateFEMs } from "./store/fem/fem";

const Frame2DComponent = () => {
  useAtom(atomEffectUpdateFEMs);
  return (
    <div className="flex flex-col gap-4">
      <TypographyH1>Porticos 2D</TypographyH1>

      <p>Ingresa los datos:</p>

      <AreDofDefinedByUser />

      <TypographyH2>Nudos</TypographyH2>

      <VerticesTable />

      <EdgesTable />

      <div className="flex flex-col gap-2">
        <VerticesErrors />

        <EdgesErrors />

        <FEMErrors />
      </div>
    </div>
  );
};

export default Frame2DComponent;
