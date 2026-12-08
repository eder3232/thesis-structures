import { useAtom } from "jotai";

import { CalendarDays, Info } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

import { atomProcedureCombination } from "@/programs/frame2d-seismic/store/combinations";
import {
  ILoadCategoriesTypes,
  loadCategoriesObject,
} from "../../interfaces/loadCategories";

interface PropsAmplifiedLoad {
  value: number;
  loadCategory: ILoadCategoriesTypes;
}

const AmplifiedLoad = ({ value, loadCategory }: PropsAmplifiedLoad) => {
  let decimals = 2;

  // factor de la categoría en la combinación que se desarrolla en el procedimiento
  const [combination] = useAtom(atomProcedureCombination);
  const factor = combination?.factors[loadCategory] ?? 0;

  return (
    <>
      <div className="ml-4 flex h-10 w-32 items-center justify-end rounded-md border border-input px-3">
        {(value * factor).toFixed(decimals)}
      </div>

      <HoverCard>
        <HoverCardTrigger asChild>
          <Button size="icon" variant="secondary">
            <Info className="h-6 w-6" />
          </Button>
        </HoverCardTrigger>
        <HoverCardContent className="w-64">
          <div className="flex flex-col">
            <span>{loadCategoriesObject[loadCategory].description}</span>
            <span>
              Factor en la combinación {combination?.name}: {factor}
            </span>
          </div>
        </HoverCardContent>
      </HoverCard>
    </>
  );
};

export default AmplifiedLoad;
