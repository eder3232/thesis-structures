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


const Results = () => {
  const [response] = useAtom(atomGetResults);
  const [areRestrictedOnTop] = useAtom(atomGetAreRestrictedOnTop);
  const [isOpen, setIsOpen] = useState(true);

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

    </div>
  );
};

export default Results;
