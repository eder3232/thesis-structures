import { useState } from "react";
import { useAtom } from "jotai";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import TypographyH3 from "@/components/typography/typography-h3";
import TypographyH4 from "@/components/typography/typography-h4";

import { ChevronsUpDown } from "lucide-react";

import ResponsePartial from "./responsePartial";

import { atomGetAreRestrictedOnTop } from "../../store/areRestrictedsOnTop";
import { atomGetResults } from "../../store/results";

import Graphic2DShear from "../graphs/graphShear/graphic2Dshear";
// import Graphic2DShear from "../graphs/graphSchema";
import Graphic2DMoment from "../graphs/graphMoment/graphic2Dmoment";
import GraphDynamicShear from "../graphs/graphDynamic/graphDynamicShear";
import Graphic2DEnvelopShear from "../graphs/graphEnvelopShear/graphic2DEnvelopShear";

const Results = () => {
  const [response] = useAtom(atomGetResults);
  const [areRestrictedOnTop] = useAtom(atomGetAreRestrictedOnTop);
  const [isOpen, setIsOpen] = useState(false);

  // console.log(response);

  return (
    <div>
      {/* Calculos  */}
      <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-2">
        <div className="flex items-center justify-between space-x-4">
          {/* <h4 className="text-sm font-semibold">
            ¿Deseas ver el procedimiento?
          </h4> */}
          <CollapsibleTrigger asChild>
            <Button>
              ¿Deseas ver el procedimiento?
              <div className="ml-2">
                <ChevronsUpDown className="h-4 w-4" />
                <span className="sr-only">Toggle</span>
              </div>
            </Button>
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent className="space-y-2">
          {response.status !== "preValidationError" &&
            response.status !== "verticesError" &&
            response.status !== "edgesError" && (
              <Tabs defaultValue="noSeismic">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="noSeismic">Sin sismo</TabsTrigger>
                  {/* seismicLeft resta la fuerza sísmica en x (hacia la izquierda) */}
                  <TabsTrigger value="seismicLeft">
                    Sismo a la izquierda
                  </TabsTrigger>
                  <TabsTrigger value="seismicRight">
                    Sismo a la derecha
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="noSeismic">
                  <ResponsePartial
                    currentResponse={response.cases.noSeismic}
                    responseStatus={response.status}
                    caseAnalysis={"noSeismic"}
                  />
                </TabsContent>
                <TabsContent value="seismicLeft">
                  <ResponsePartial
                    currentResponse={response.cases.seismicLeft}
                    responseStatus={response.status}
                    caseAnalysis={"seismicLeft"}
                  />
                </TabsContent>
                <TabsContent value="seismicRight">
                  <ResponsePartial
                    currentResponse={response.cases.seismicRight}
                    responseStatus={response.status}
                    caseAnalysis={"seismicRight"}
                  />
                </TabsContent>
              </Tabs>
            )}
        </CollapsibleContent>
      </Collapsible>

      {/* Gráficos */}
      <div className="flex flex-col gap-4">
        <TypographyH3>Gráficos:</TypographyH3>

        <p>Gráficos de los resultados:</p>

        <div className="flex flex-col gap-6">
          <TypographyH4>Diagrama de fuerza cortante:</TypographyH4>
          {/* <Graphic2DShear caseType="noSeismic" /> */}
          <GraphDynamicShear />
        </div>

        <div className="flex flex-col gap-6">
          <TypographyH4>Diagrama de momento flector:</TypographyH4>
          <Graphic2DMoment caseType="noSeismic" />
        </div>

        <p className="text-xl font-bold">Fin de los resultados!</p>

        {/* <div className="flex flex-col gap-6">
                <TypographyH4>Gráfico de deformaciones:</TypographyH4>
                <Graph2DDeformed />
              </div> */}
      </div>
    </div>
  );
};

export default Results;
