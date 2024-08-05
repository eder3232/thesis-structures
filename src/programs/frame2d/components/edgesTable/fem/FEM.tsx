import { useAtom } from "jotai";

import { Calculator, Check, MinusCircle, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import EderInput from "@/components/shared/utils/ederInput";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Separator } from "@/components/ui/separator";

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

import { atomGetEdges } from "../../../store/edges";
import {
  atomGetFEM,
  atomSetLoadPointAdd,
  atomSetFEMAreUserInputCustomFEM,
} from "../../../store/fem/fem";
import { Checkbox } from "@/components/ui/checkbox";
import LoadList from "./loadsList";
import { atomGetEdgesErrors } from "../../../store/errors/edgesErrors";
import { atomGetVerticesErrors } from "../../../store/errors/verticesErrors";
import Image from "next/image";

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

              {/* Botones para agregar cargas */}

              <div
                className={cn(
                  "flex flex-col gap-2 border bg-neutral-100 px-2 py-4",
                  "[&_.spanCharge]:font-bold",
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-12justify-center relative flex h-12 md:h-16 md:w-16">
                      <Image
                        src="/imagesForPrograms/frame2d/loadsIcons/pointLoadIcon.jpg"
                        alt="pointLoad"
                        height={40}
                        width={40}
                        className="h-full w-auto"
                      />
                    </div>

                    <span className="spanCharge">Carga puntual</span>
                  </div>

                  <Button
                    size="icon"
                    onClick={() => {
                      setAddLoadPoint({ index });
                    }}
                  >
                    <PlusCircle className="h-6 w-6" />
                  </Button>
                </div>

                <Separator className="mt-2" />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-12justify-center relative flex h-12 md:h-16 md:w-16">
                      <Image
                        src="/imagesForPrograms/frame2d/loadsIcons/distributedLoadIcon.jpg"
                        alt="distributedLoad"
                        height={40}
                        width={40}
                        className="h-full w-auto"
                      />
                    </div>
                    <span className="spanCharge">Carga distribuida</span>
                  </div>

                  <Button
                    size="icon"
                    onClick={() => {
                      console.log("Agregar carga distribuida");
                    }}
                  >
                    <PlusCircle className="h-6 w-6" />
                  </Button>
                </div>

                <Separator className="mt-2" />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-12justify-center relative flex h-12 md:h-16 md:w-16">
                      <Image
                        // style={{ objectFit: "contain" }}
                        src="/imagesForPrograms/frame2d/loadsIcons/momentIcon.jpg"
                        alt="momentLoad"
                        height={40}
                        width={40}
                        className="h-full w-auto"
                      />
                    </div>
                    <span className="spanCharge">Momento</span>
                  </div>

                  <Button
                    size="icon"
                    onClick={() => {
                      console.log("Agregar carga distribuida");
                    }}
                  >
                    <PlusCircle className="h-6 w-6" />
                  </Button>
                </div>
              </div>

              {/* Lista de cargas aplicadas */}

              <LoadList edgeIndex={index} />

              {/* Custom input  para los FEM */}
            </div>
          </DialogContent>
        </Dialog>
      </TableCell>
    </>
  );
};

export default FEM;
