import { useAtom } from "jotai";
import Image from "next/image";

import { cn } from "@/lib/utils";
import {
  Calculator,
  Check,
  ChevronsUpDown,
  MinusCircle,
  PlusCircle,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import EderInput from "@/components/shared/utils/ederInput";

import { atomGetEdges } from "../../../store/edges";
import {
  atomGetFEM,
  atomSetLoadPointAdd,
  atomSetFEMAreUserInputCustomFEM,
} from "../../../store/fem/fem";
import { atomGetEdgesErrors } from "../../../store/errors/edgesErrors";
import { atomGetVerticesErrors } from "../../../store/errors/verticesErrors";

import CustomFEM from "./customFEM";
import AddLoadsButtons from "./addLoadsButtons";
import LoadList from "./loadsList";

interface Props {
  // edge: IInputReactEdges
  index: number;
}
const FEM = ({ index }: Props) => {
  const [edges] = useAtom(atomGetEdges);

  const [FEM] = useAtom(atomGetFEM);

  const [edgesErrors] = useAtom(atomGetEdgesErrors);
  const [verticesErrors] = useAtom(atomGetVerticesErrors);

  const [, setFEMAreUserInputCustomFEM] = useAtom(
    atomSetFEMAreUserInputCustomFEM,
  );

  const [, setAddLoadPoint] = useAtom(atomSetLoadPointAdd);

  const currentEdge = [
    edges[index].femIX,
    edges[index].femIY,
    edges[index].femIZ,
    edges[index].femJX,
    edges[index].femJY,
    edges[index].femJZ,
  ];

  const currentFEM = FEM[index];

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
                Puedes agregar las cargas aplicadadas de los tipos de carga
                disponibles, o puedes ingresar tus propios momentos de
                empotramiento perfecto.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-4">
              {/* Switch para que el usuario pueda ingresar sus propios datos. */}

              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={currentFEM.areUserInputCustomFEM}
                  onCheckedChange={(e) => {
                    if (typeof e === "boolean") {
                      setFEMAreUserInputCustomFEM({ index, value: e });
                    }
                  }}
                  id="areUserInputCustomFEM"
                />

                <label htmlFor="areUserInputCustomFEM">
                  ¿Deseas ingresar tus propios momentos de empotramiento
                  perfecto?
                </label>
              </div>

              <Collapsible
                open={!currentFEM.areUserInputCustomFEM}
                onOpenChange={(e) =>
                  setFEMAreUserInputCustomFEM({ index, value: !e })
                }
                className="w-full space-y-2"
              >
                <div className="flex items-center justify-between space-x-4 px-4">
                  <h4 className="text-sm font-semibold">
                    Aquí puedes ingresar las cargas aplicadas de manera
                    interactiva:
                  </h4>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-9 p-0">
                      <ChevronsUpDown className="h-4 w-4" />
                      <span className="sr-only">Toggle</span>
                    </Button>
                  </CollapsibleTrigger>
                </div>
                {/* <div className="rounded-md border px-4 py-3 font-mono text-sm">
                  @radix-ui/primitives
                </div> */}
                <CollapsibleContent className="space-y-2">
                  {/* Botones para agregar cargas */}

                  <AddLoadsButtons index={index} />

                  {/* Lista de cargas aplicadas */}

                  <LoadList edgeIndex={index} />
                </CollapsibleContent>
              </Collapsible>

              <Collapsible
                open={currentFEM.areUserInputCustomFEM}
                onOpenChange={(e) =>
                  setFEMAreUserInputCustomFEM({ index, value: e })
                }
                className="w-full space-y-2"
              >
                <div className="flex items-center justify-between space-x-4 px-4">
                  <h4 className="text-sm font-semibold">
                    O puedes ingresar tus propios momentos de empotramiento
                    perfecto aquí:
                  </h4>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-9 p-0">
                      <ChevronsUpDown className="h-4 w-4" />
                      <span className="sr-only">Toggle</span>
                    </Button>
                  </CollapsibleTrigger>
                </div>
                {/* <div className="rounded-md border px-4 py-3 font-mono text-sm">
                  @radix-ui/primitives
                </div> */}
                <CollapsibleContent className="space-y-2">
                  {/* Custom input  para los FEM */}

                  <CustomFEM index={index} />
                </CollapsibleContent>
              </Collapsible>
            </div>
          </DialogContent>
        </Dialog>
      </TableCell>
    </>
  );
};

export default FEM;
