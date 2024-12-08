import { useAtom } from "jotai";

import { CalendarDays, Info } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

import { atomGetFactorDead, atomGetFactorLive } from "../../store/factors";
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

  const [factorDead] = useAtom(atomGetFactorDead);
  const [factorLive] = useAtom(atomGetFactorLive);

  let factor: number;
  if (loadCategory === "dead") {
    factor = factorDead;
  } else if (loadCategory === "live") {
    factor = factorLive;
  } else {
    factor = 1;
  }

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
            <span>Factor de amplificación: {factor}</span>
          </div>
        </HoverCardContent>
      </HoverCard>
    </>
  );
};

export default AmplifiedLoad;
