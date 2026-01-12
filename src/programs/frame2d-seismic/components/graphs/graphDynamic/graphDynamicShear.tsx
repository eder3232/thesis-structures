import { Button } from "@/components/ui/button";
import { ICasesType } from "@/programs/frame2d-seismic/interfaces/results";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import Graphic2DShear from "../graphShear/graphic2Dshear";

const GraphDynamicShear = () => {
  const [caseType, setCaseType] = useState<ICasesType>("seismicLeft");

  return (
    <div>
      <div>Sin carga Sísmica</div>
      <Graphic2DShear caseType="noSeismic" />
      <div>Con carga sísmica:</div>
      <div className="flex w-48 justify-around">
        <Button onClick={() => setCaseType("seismicLeft")}>
          <ArrowLeft />
        </Button>
        <Button onClick={() => setCaseType("seismicRight")}>
          <ArrowRight />
        </Button>
      </div>

      <Graphic2DShear caseType={caseType} />
    </div>
  );
};

export default GraphDynamicShear;
