import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, MoveDown } from "lucide-react";
import { useTheme } from "next-themes";
import styled from "styled-components";
import { LoadType, loadTypesObject } from "../../utils/loadTypes";
import { atomGetVertices, atomSetVerticesForces } from "../../store/vertices";
import { useAtom } from "jotai";
import EderInput from "@/components/shared/utils/ederInput";
import { AxisDOFArray } from "../../interfaces/axis";

// import "./forces.css";

const hexToRgba = (hex: string, alpha: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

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
      hexToRgba(props["data-color"], 0.1) || "transparent"};
  }
`;

interface Props {
  indexColumn: number;
}

const Forces = ({ indexColumn: index }: Props) => {
  const loadTypes: LoadType[] = Object.keys(loadTypesObject) as LoadType[];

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
          <DialogDescription>
            <Tabs defaultValue="death" className="large:w-[400px] w-full">
              <TabsList className="grid h-auto w-full grid-cols-2 gap-4">
                {loadTypes.map((loadType) => (
                  <StyledTabTrigger
                    key={loadType}
                    value={loadType}
                    data-color-light={loadTypesObject[loadType].colorLight}
                    data-color-dark={loadTypesObject[loadType].colorDark}
                    data-color={
                      theme === "light"
                        ? loadTypesObject[loadType].colorLight
                        : loadTypesObject[loadType].colorDark
                    }
                  >
                    {loadTypesObject[loadType].icon}
                    {loadTypesObject[loadType].description}
                  </StyledTabTrigger>
                ))}
              </TabsList>
              {loadTypes.map((loadType) => (
                <StyledTabsContent
                  value={loadType}
                  key={loadType}
                  data-color={
                    theme === "light"
                      ? loadTypesObject[loadType].colorLight
                      : loadTypesObject[loadType].colorDark
                  }
                  className="space-y-2 rounded py-4"
                >
                  {AxisDOFArray.map((axis) => (
                    <div
                      key={axis}
                      className="mx-2 flex items-center gap-4 rounded border p-2"
                    >
                      <p>{axis}</p>
                      <EderInput
                        className="w-32"
                        value={vertices[index]["forces"][loadType][axis]}
                        onChange={(value) =>
                          setVerticesForces({
                            index,
                            axis,
                            value,
                            loadType,
                          })
                        }
                      />
                    </div>
                  ))}
                </StyledTabsContent>
              ))}
            </Tabs>
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
};

export default Forces;
