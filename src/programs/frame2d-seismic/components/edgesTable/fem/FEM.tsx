import { useAtom } from "jotai";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TableCell } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator } from "lucide-react";

import { atomGetEdges, atomGetTotalForces } from "../../../store/edges";
import { atomGetEdgesErrors } from "../../../store/errors/edgesErrors";
import { atomGetVerticesErrors } from "../../../store/errors/verticesErrors";

import { atomGetCurrentShowFEM } from "../../../store/fem/currentShowFEM";

import {
  ILoadCategoriesTypes,
  loadCategoriesObject,
} from "@/programs/frame2d-seismic/interfaces/loadCategories";
import { hexToRgba } from "@/programs/frame2d-seismic/utils/hexToRgba";
import { useTheme } from "next-themes";
import styled from "styled-components";
import AddLoadsButtons from "./addLoadsButtons";
import LoadList from "./loadsList";

interface ITabsTrigger {
  "data-color": string; // Define explícitamente el atributo personalizado
}

const StyledTabTrigger = styled(TabsTrigger)<ITabsTrigger>`
  &[data-state="active"] {
    background-color: ${(props) => props["data-color"] || "transparent"};
  }
`;

interface ITabsContent {
  "data-color": string; // Define explícitamente el atributo personalizado
}

const StyledTabsContent = styled(TabsContent)<ITabsContent>`
  &[data-state="active"] {
    background-color: ${(props) =>
      hexToRgba(props["data-color"], 0.3) || "transparent"};
  }
`;

interface Props {
  // edge: IInputReactEdges
  index: number;
}
const FEM = ({ index }: Props) => {
  const loadTypes: ILoadCategoriesTypes[] = Object.keys(
    loadCategoriesObject,
  ) as ILoadCategoriesTypes[];

  const [getCurrentShowFEM] = useAtom(atomGetCurrentShowFEM);

  const { theme, setTheme } = useTheme();

  const [edges] = useAtom(atomGetEdges);

  // const [FEM] = useAtom(atomGetFEM);

  const [edgesErrors] = useAtom(atomGetEdgesErrors);
  const [verticesErrors] = useAtom(atomGetVerticesErrors);
  const [getTotalForces] = useAtom(atomGetTotalForces);
  // console.log(edgesErrors);
  // console.log(verticesErrors);

  const currentEdge = [
    getTotalForces[index][getCurrentShowFEM].femIX,
    getTotalForces[index][getCurrentShowFEM].femIY,
    getTotalForces[index][getCurrentShowFEM].femIZ,
    getTotalForces[index][getCurrentShowFEM].femJX,
    getTotalForces[index][getCurrentShowFEM].femJY,
    getTotalForces[index][getCurrentShowFEM].femJZ,
  ];

  return (
    <>
      {currentEdge.map((e, i) => (
        <TableCell key={i} className="h-full">
          <div className="h-full w-32 rounded-md border border-input px-3 py-2 text-right text-sm ring-offset-background">
            {e.toFixed(2)}
          </div>
        </TableCell>
      ))}
      <TableCell className="whitespace-nowrap text-center">
        <Dialog>
          <DialogTrigger asChild>
            <Button
              size="icon"
              disabled={edgesErrors.length > 0 || verticesErrors.length > 0}
            >
              <Calculator className="h-6 w-6" />
            </Button>
          </DialogTrigger>

          <DialogContent className="max-h-max w-full overflow-x-auto md:max-h-[640px] md:max-w-[720px]">
            <DialogHeader>
              <DialogTitle>Momentos de empotramiento perfecto</DialogTitle>

              <DialogDescription>
                Ingresa aquí los momentos de empotramiento perfecto, puedes
                ingresar cargas muertas y vivas.
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="death" className="large:w-[400px] w-full">
              <TabsList className="grid h-auto w-full grid-cols-2 gap-4">
                {loadTypes.map((loadType) => (
                  <StyledTabTrigger
                    key={loadType}
                    value={loadType}
                    data-color-light={loadCategoriesObject[loadType].colorLight}
                    data-color-dark={loadCategoriesObject[loadType].colorDark}
                    data-color={
                      theme === "light"
                        ? loadCategoriesObject[loadType].colorLight
                        : loadCategoriesObject[loadType].colorDark
                    }
                  >
                    {loadCategoriesObject[loadType].icon}
                    {loadCategoriesObject[loadType].description}
                  </StyledTabTrigger>
                ))}
              </TabsList>
              {loadTypes.map((loadType) => (
                <StyledTabsContent
                  value={loadType}
                  key={loadType}
                  data-color={
                    theme === "light"
                      ? loadCategoriesObject[loadType].colorLight
                      : loadCategoriesObject[loadType].colorDark
                  }
                  className="space-y-2 rounded py-4"
                >
                  <AddLoadsButtons index={index} loadCategory={loadType} />
                  <LoadList edgeIndex={index} loadCategory={loadType} />
                </StyledTabsContent>
              ))}
            </Tabs>
          </DialogContent>
        </Dialog>
      </TableCell>
    </>
  );
};

export default FEM;
