import { useAtom } from "jotai";
import Image from "next/image";

import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import EderInput from "@/components/shared/utils/ederInput";

import { X } from "lucide-react";

import {
  atomSetLoadDistributeIntermediatedUpdate,
  atomSetLoadDistributedIntermediateDelete,
} from "../../../../store/fem/loadDistributedIntermediate";
import { atomGetEdgeLength } from "../../../../store/edges";
import { atomGetFEM } from "../../../../store/fem/fem";

interface IPointLoad {
  loadIndex: number;
  edgeIndex: number;
}

const DistributedIntermediateLoad = ({ loadIndex, edgeIndex }: IPointLoad) => {
  const [FEM] = useAtom(atomGetFEM);
  const currentFEM = FEM[edgeIndex];
  const currentLoad = currentFEM.loads.distributedIntermediate[loadIndex];

  const [edgeLength] = useAtom(atomGetEdgeLength);

  const [, setLoadUpdate] = useAtom(atomSetLoadDistributeIntermediatedUpdate);
  const [, setLoadDelete] = useAtom(atomSetLoadDistributedIntermediateDelete);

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
      <div>
        <span className="font-semibold italic">
          Carga distribuida intermedia #{loadIndex + 1}
        </span>
      </div>
      <div className="relative flex h-12 w-24 justify-center md:h-48 md:w-96">
        <Image
          // style={{ objectFit: "contain" }}
          className="h-full w-auto"
          src="/imagesForPrograms/frame2d/loads/distributedIntermediateLoad.jpg"
          alt="pointLoad"
          width={200}
          height={100}
        />
      </div>

      <div className="absolute right-0 top-0 p-4">
        <Button
          size="icon"
          className="bg-red-500 hover:bg-red-600"
          onClick={() => setLoadDelete({ edgeIndex, loadIndex })}
        >
          <X className="h-6 w-6" />
        </Button>
      </div>

      {/* Parametros */}
      <div className="flex flex-col md:flex-row md:flex-wrap">
        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="load">W</Label>
          <EderInput
            value={currentLoad.load}
            onChange={(value) => {
              setLoadUpdate({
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
          <Label htmlFor="load">a</Label>
          <EderInput
            value={currentLoad.start}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                field: "start",
                value,
              });
            }}
            id="load"
          />
        </div>

        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="load">b</Label>
          <EderInput
            value={currentLoad.end}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                field: "end",
                value,
              });
            }}
            id="load"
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
            <Input value={currentLoad.FEM.femIX.toFixed(decimals)} disabled />
          </div>

          <div className="containerDiv">
            <Label>Iy</Label>
            <Input value={currentLoad.FEM.femIY.toFixed(decimals)} disabled />
          </div>

          <div className="containerDiv">
            <Label>Iz</Label>
            <Input value={currentLoad.FEM.femIZ.toFixed(decimals)} disabled />
          </div>
        </div>

        <div className="flex min-w-min flex-col gap-2 lg:flex-row">
          <div className="containerDiv">
            <Label>Jx</Label>
            <Input value={currentLoad.FEM.femJX.toFixed(decimals)} disabled />
          </div>

          <div className="containerDiv">
            <Label>Jy</Label>
            <Input value={currentLoad.FEM.femJY.toFixed(decimals)} disabled />
          </div>

          <div className="containerDiv">
            <Label>Jz</Label>
            <Input value={currentLoad.FEM.femJZ.toFixed(decimals)} disabled />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DistributedIntermediateLoad;
