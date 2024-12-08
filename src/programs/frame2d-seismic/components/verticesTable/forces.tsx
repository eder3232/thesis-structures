import EderInput from "@/components/shared/utils/ederInput";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAtom } from "jotai";
import { Calculator, MoveDown } from "lucide-react";
import { useTheme } from "next-themes";
import styled from "styled-components";
import { AxisDOFArray } from "../../interfaces/axis";
import {
  ILoadCategoriesTypes,
  loadCategoriesObject,
} from "../../interfaces/loadCategories";
import { atomGetVertices, atomSetVerticesForces } from "../../store/vertices";
import { hexToRgba } from "../../utils/hexToRgba";
import AmplifiedLoad from "./amplifiedLoad";

// import "./forces.css";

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
  indexColumn: number;
}

const Forces = ({ indexColumn: index }: Props) => {
  const loadCategoriesTypes: ILoadCategoriesTypes[] = Object.keys(
    loadCategoriesObject,
  ) as ILoadCategoriesTypes[];

  const { theme, setTheme } = useTheme();

  const [, setVerticesForces] = useAtom(atomSetVerticesForces);

  const [vertices] = useAtom(atomGetVertices);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="w-full border border-primary hover:bg-primary/10"
          // disabled={edgesErrors.length > 0 || verticesErrors.length > 0}
        >
          <Calculator className="h-6 w-6 text-primary" />
          <MoveDown className="h-6 w-6" />
        </Button>
      </DialogTrigger>
      <DialogContent className="w-full lg:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Fuerzas:</DialogTitle>
          <DialogDescription></DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="death" className="large:w-[400px] w-full">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-4">
            {loadCategoriesTypes.map((loadCategory) => (
              <StyledTabTrigger
                key={loadCategory}
                value={loadCategory}
                data-color-light={loadCategoriesObject[loadCategory].colorLight}
                data-color-dark={loadCategoriesObject[loadCategory].colorDark}
                data-color={
                  theme === "light"
                    ? loadCategoriesObject[loadCategory].colorLight
                    : loadCategoriesObject[loadCategory].colorDark
                }
              >
                {loadCategoriesObject[loadCategory].icon}
                {loadCategoriesObject[loadCategory].description}
              </StyledTabTrigger>
            ))}
          </TabsList>
          {loadCategoriesTypes.map((loadCategory) => (
            <StyledTabsContent
              value={loadCategory}
              key={loadCategory}
              data-color={
                theme === "light"
                  ? loadCategoriesObject[loadCategory].colorLight
                  : loadCategoriesObject[loadCategory].colorDark
              }
              className="space-y-2 rounded py-4"
            >
              {AxisDOFArray.map((axis) => (
                <div
                  key={axis}
                  className="mx-2 flex items-center gap-4 rounded border p-2"
                >
                  <span>{axis}</span>
                  <EderInput
                    className="w-32"
                    value={vertices[index]["forces"][loadCategory][axis]}
                    onChange={(value) =>
                      setVerticesForces({
                        index,
                        axis,
                        value,
                        loadType: loadCategory,
                      })
                    }
                    disabled={vertices[index]["isRestricted"][axis]}
                  />
                  <AmplifiedLoad
                    value={vertices[index]["forces"][loadCategory][axis]}
                    loadCategory={loadCategory}
                  />
                </div>
              ))}
            </StyledTabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default Forces;
