import { useAtom } from "jotai";

import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import { PlusCircle } from "lucide-react";
import { atomSetLoadPointAdd } from "../../../store/fem/loadPoint";
import { atomSetLoadDistributedAdd } from "../../../store/fem/loadDistributed";
import { atomSetLoadDistributedIntermediateAdd } from "../../../store/fem/loadDistributedIntermediate";
import { atomSetLoadMomentAdd } from "../../../store/fem/loadMoment";
import { atomSetLoadCustomAdd } from "../../../store/fem/loadCustom";

import { ILoadCategoriesTypes } from "../../../interfaces/loadCategories";

interface Props {
  index: number;
  loadCategory: ILoadCategoriesTypes;
}

const AddLoadsButtons = ({ index, loadCategory }: Props) => {
  const [, setLoadPointAdd] = useAtom(atomSetLoadPointAdd);
  const [, setLoadDistributedAdd] = useAtom(atomSetLoadDistributedAdd);
  const [, setLoadDistributedIntermediateAdd] = useAtom(
    atomSetLoadDistributedIntermediateAdd,
  );
  const [, setLoadMomentAdd] = useAtom(atomSetLoadMomentAdd);
  const [, setLoadCustomAdd] = useAtom(atomSetLoadCustomAdd);

  return (
    <div
      className={cn(
        "flex flex-col gap-2 border px-2 py-4",
        "[&_.spanCharge]:font-bold",
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative flex h-6 w-6 justify-center md:h-8 md:w-8">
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
          onClick={() => setLoadPointAdd({ index, loadCategory })}
        >
          <PlusCircle className="h-6 w-6" />
        </Button>
      </div>

      <Separator className="mt-2" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative flex h-6 w-6 justify-center md:h-8 md:w-8">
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
          onClick={() => setLoadDistributedAdd({ index, loadCategory })}
        >
          <PlusCircle className="h-6 w-6" />
        </Button>
      </div>

      <Separator className="mt-2" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative flex h-6 w-6 justify-center md:h-8 md:w-8">
            <Image
              src="/imagesForPrograms/frame2d/loadsIcons/distributedIntermediateLoadIcon.jpg"
              alt="distributedLoad"
              height={40}
              width={40}
              className="h-full w-auto"
            />
          </div>
          <span className="spanCharge">Carga distribuida intermedia</span>
        </div>

        <Button
          size="icon"
          onClick={() =>
            setLoadDistributedIntermediateAdd({ index, loadCategory })
          }
        >
          <PlusCircle className="h-6 w-6" />
        </Button>
      </div>

      <Separator className="mt-2" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative flex h-6 w-6 justify-center md:h-8 md:w-8">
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
          onClick={() => setLoadMomentAdd({ index, loadCategory })}
        >
          <PlusCircle className="h-6 w-6" />
        </Button>
      </div>

      <Separator className="mt-2" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative flex h-6 w-6 justify-center md:h-8 md:w-8">
            <Image
              // style={{ objectFit: "contain" }}
              src="/imagesForPrograms/frame2d/loadsIcons/customLoadIcon.jpg"
              alt="customLoadIcon"
              height={40}
              width={40}
              className="h-full w-auto"
            />
          </div>
          <span className="spanCharge">Personalizado</span>
        </div>

        <Button
          size="icon"
          onClick={() => setLoadCustomAdd({ index, loadCategory })}
        >
          <PlusCircle className="h-6 w-6" />
        </Button>
      </div>
    </div>
  );
};

export default AddLoadsButtons;
