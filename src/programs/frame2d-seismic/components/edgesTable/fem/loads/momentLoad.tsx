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
  atomGetEdgeComputedAttributes,
  atomGetEdges,
} from "../../../../store/edges";
import {
  atomSetLoadMomentDelete,
  atomSetLoadMomentUpdate,
} from "../../../../store/fem/loadMoment";
import {
  ILoadCategoriesTypes,
  loadCategoriesObject,
} from "../../../../interfaces/loadCategories";
import ShowFEM from "./showFEM";

interface IPointLoad {
  loadIndex: number;
  edgeIndex: number;
  loadCategory: ILoadCategoriesTypes;
}

const MomentLoad = ({ loadIndex, edgeIndex, loadCategory }: IPointLoad) => {
  const [edges] = useAtom(atomGetEdges);
  const [, setLoadUpdate] = useAtom(atomSetLoadMomentUpdate);
  const [, setLoadDelete] = useAtom(atomSetLoadMomentDelete);
  const [edgeComputedAttributes] = useAtom(atomGetEdgeComputedAttributes);

  const currentLoad =
    edges[edgeIndex]["fem"][loadCategory]["moment"][loadIndex];
  if (edgeComputedAttributes.isOk === false) {
    return (
      <Alert variant={"error"}>
        Existe algún error en la geometría de los elementos.
      </Alert>
    );
  }
  const length = edgeComputedAttributes.payload[edgeIndex].length;

  const decimals = 2;

  return (
    <div className="relative space-y-4 border px-2 py-4">
      <div className="flex flex-col">
        <span className="font-semibold italic">
          Carga puntual #{loadIndex + 1}
        </span>
        <span className="text-sm font-light italic text-primary/80">
          {loadCategoriesObject[loadCategory].description}
        </span>
      </div>
      <div className="relative flex h-12 w-24 justify-center md:h-48 md:w-96">
        <Image
          // style={{ objectFit: "contain" }}
          className="h-full w-auto"
          src="/imagesForPrograms/frame2d/loads/momentLoad.jpg"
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
      <div className="flex flex-col md:flex-row md:flex-wrap">
        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="load">P</Label>
          <EderInput
            value={currentLoad.load}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                loadCategory,
                field: "load",
                value,
              });
            }}
            id="load"
            className="text-right"
          />
        </div>

        <div className="grid w-full max-w-32 items-center gap-1.5">
          <Label htmlFor="position">x</Label>
          <EderInput
            value={currentLoad.position}
            onChange={(value) => {
              setLoadUpdate({
                edgeIndex,
                loadIndex,
                loadCategory,
                field: "position",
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

export default MomentLoad;
