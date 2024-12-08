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
  atomSetLoadPointDelete,
  atomSetLoadPointUpdate,
} from "../../../../store/fem/loadPoint";
import {
  atomGetEdgeComputedAttributes,
  atomGetEdges,
} from "../../../../store/edges";
import {
  ILoadCategoriesTypes,
  loadCategoriesObject,
} from "../../../../interfaces/loadCategories";
import ShowFEM from "./showFEM";
import {
  atomSetLoadCustomDelete,
  atomSetLoadCustomUpdate,
} from "../../../../store/fem/loadCustom";

interface IPointLoad {
  loadIndex: number;
  edgeIndex: number;
  loadCategory: ILoadCategoriesTypes;
}

const CustomLoad = ({ loadIndex, edgeIndex, loadCategory }: IPointLoad) => {
  const [edges] = useAtom(atomGetEdges);
  const [, setLoadUpdate] = useAtom(atomSetLoadCustomUpdate);
  const [, setLoadDelete] = useAtom(atomSetLoadCustomDelete);
  const [edgeComputedAttributes] = useAtom(atomGetEdgeComputedAttributes);

  const currentLoad =
    edges[edgeIndex]["fem"][loadCategory]["custom"][loadIndex];

  if (edgeComputedAttributes.isOk === false) {
    return (
      <Alert variant={"error"}>
        Existe algún error en la geometría de los elementos.
      </Alert>
    );
  }
  const length = edgeComputedAttributes.payload[edgeIndex].length;

  //Se nombra al setter como setLoadUpdate para no cambiar sus dependencias, y solo cambiar la importación.

  if (edgeComputedAttributes === null) {
    return (
      <Alert variant={"error"}>
        Existe algún error en la geometría de los elementos.
      </Alert>
    );
  }

  const decimals = 2;

  return (
    <div className="relative space-y-4 border px-2 py-4">
      <div className="flex flex-col">
        <span className="font-semibold">Carga puntual #{loadIndex + 1}</span>
        <span className="text-sm font-light italic text-muted-foreground">
          {loadCategoriesObject[loadCategory].description}
        </span>
      </div>
      <div className="relative flex h-12 w-24 justify-center md:h-48 md:w-96">
        <Image
          // style={{ objectFit: "contain" }}
          className="h-full w-auto"
          src="/imagesForPrograms/frame2d/loads/customLoad.jpg"
          alt="pointLoad"
          width={200}
          height={100}
        />
      </div>

      <div className="absolute right-0 top-0 p-4">
        <Button
          size="icon"
          className="bg-red-500 hover:bg-red-600"
          onClick={() => setLoadDelete({ edgeIndex, loadIndex, loadCategory })}
        >
          <X className="h-6 w-6" />
        </Button>
      </div>

      {/* Parametros */}
      <div className="inline-grid grid-cols-1 gap-2 md:grid-cols-3">
        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="load">IX</Label>
          <EderInput
            value={currentLoad.femIX}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                loadCategory,
                field: "femIX",
                value,
              });
            }}
            id="load"
          />
        </div>

        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="position">IY</Label>
          <EderInput
            value={currentLoad.femIY}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                loadCategory,
                field: "femIY",
                value,
              });
            }}
            id="position"
          />
        </div>
        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="position">IZ</Label>
          <EderInput
            value={currentLoad.femIZ}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                loadCategory,
                field: "femIZ",
                value,
              });
            }}
            id="position"
          />
        </div>
        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="position">JX</Label>
          <EderInput
            value={currentLoad.femJX}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                loadCategory,
                field: "femJX",
                value,
              });
            }}
            id="position"
          />
        </div>
        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="position">JY</Label>
          <EderInput
            value={currentLoad.femJY}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                loadCategory,
                field: "femJY",
                value,
              });
            }}
            id="position"
          />
        </div>

        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="position">JZ</Label>
          <EderInput
            value={currentLoad.femJZ}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                loadCategory,
                field: "femJZ",
                value,
              });
            }}
            id="position"
          />
        </div>

        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label>L</Label>
          <Input
            value={length.toFixed(decimals)}
            disabled
            className="text-right"
          />
        </div>
      </div>

      {/* FEM */}

      <ShowFEM data={currentLoad.FEM} loadCategory={loadCategory} />
    </div>
  );
};

export default CustomLoad;
