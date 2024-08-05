import EderInput from "@/components/shared/utils/ederInput";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  atomGetFEM,
  atomSetLoadPointDelete,
  atomSetLoadPointUpdate,
} from "../../../../store/fem/fem";
import Image from "next/image";
import React, { useState } from "react";
import { useAtom } from "jotai";
import { atomGetEdgeLength } from "../../../../store/edges";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface IPointLoad {
  loadIndex: number;
  edgeIndex: number;
}

const PointLoad = ({ loadIndex, edgeIndex }: IPointLoad) => {
  const [FEM] = useAtom(atomGetFEM);
  const currentFEM = FEM[edgeIndex];

  const [edgeLength] = useAtom(atomGetEdgeLength);

  const [, setLoadPointUpdate] = useAtom(atomSetLoadPointUpdate);

  const [, setLoadPointDelete] = useAtom(atomSetLoadPointDelete);

  if (edgeLength === null) {
    return (
      <Alert variant={"error"}>
        Existe algún error en la geometría de los elementos.
      </Alert>
    );
  }

  const decimals = 2;

  return (
    <div className="relative space-y-4 border px-2 py-4">
      <div className="relative flex h-12 w-24 justify-center md:h-48 md:w-96">
        <Image
          // style={{ objectFit: "contain" }}
          className="h-full w-auto"
          src="/imagesForPrograms/frame2d/loads/pointLoad.jpg"
          alt="pointLoad"
          width={200}
          height={100}
        />
      </div>

      <div className="absolute right-0 top-0 p-4">
        <Button
          size="icon"
          className="bg-red-500 hover:bg-red-600"
          onClick={() => setLoadPointDelete({ edgeIndex, loadIndex })}
        >
          <X className="h-6 w-6" />
        </Button>
      </div>

      {/* Parametros */}
      <div className="flex flex-col md:flex-row md:flex-wrap">
        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="load">P</Label>
          <EderInput
            value={currentFEM.loads.point[loadIndex].load}
            onChange={(value) => {
              setLoadPointUpdate({
                edgeIndex,
                loadIndex,
                field: "load",
                value,
              });
            }}
            id="load"
          />
        </div>

        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="position">x</Label>
          <EderInput
            value={currentFEM.loads.point[loadIndex].position}
            onChange={(value) => {
              setLoadPointUpdate({
                edgeIndex,
                loadIndex,
                field: "position",
                value,
              });
            }}
            id="position"
          />
        </div>

        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label>L</Label>
          <Input value={edgeLength[edgeIndex]!.toFixed(2)} disabled />
        </div>
      </div>

      {/* FEM */}
      <div
        className={cn(
          "flex w-auto flex-row gap-4 lg:flex-col",
          "[&_.containerDiv]:grid [&_.containerDiv]:w-32 [&_.containerDiv]:max-w-32 [&_.containerDiv]:items-center [&_.containerDiv]:gap-1.5",
        )}
      >
        <div className="flex min-w-min flex-col gap-2 lg:flex-row">
          <div className="containerDiv">
            <Label>Ix</Label>
            <Input
              value={currentFEM.loads.point[loadIndex].FEM.femIX.toFixed(
                decimals,
              )}
              disabled
            />
          </div>

          <div className="containerDiv">
            <Label>Iy</Label>
            <Input
              value={currentFEM.loads.point[loadIndex].FEM.femIY.toFixed(
                decimals,
              )}
              disabled
            />
          </div>

          <div className="containerDiv">
            <Label>Iz</Label>
            <Input
              value={currentFEM.loads.point[loadIndex].FEM.femIZ.toFixed(
                decimals,
              )}
              disabled
            />
          </div>
        </div>

        <div className="flex min-w-min flex-col gap-2 lg:flex-row">
          <div className="containerDiv">
            <Label>Jx</Label>
            <Input
              value={currentFEM.loads.point[loadIndex].FEM.femJX.toFixed(
                decimals,
              )}
              disabled
            />
          </div>

          <div className="containerDiv">
            <Label>Jy</Label>
            <Input
              value={currentFEM.loads.point[loadIndex].FEM.femJY.toFixed(
                decimals,
              )}
              disabled
            />
          </div>

          <div className="containerDiv">
            <Label>Jz</Label>
            <Input
              value={currentFEM.loads.point[loadIndex].FEM.femJZ.toFixed(
                decimals,
              )}
              disabled
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PointLoad;
