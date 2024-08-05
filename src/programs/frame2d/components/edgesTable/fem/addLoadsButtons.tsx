import { useAtom } from "jotai";

import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import { PlusCircle } from "lucide-react";
import { atomSetLoadPointAdd } from "@/programs/frame2d/store/fem/fem";

interface Props {
  index: number;
}

const AddLoadsButtons = ({ index }: Props) => {
  const [, setAddLoadPoint] = useAtom(atomSetLoadPointAdd);
  return (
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
  );
};

export default AddLoadsButtons;
