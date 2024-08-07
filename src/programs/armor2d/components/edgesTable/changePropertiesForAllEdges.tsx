import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAtom } from "jotai";
import { atomGetEdges, atomSetEdgesAllNumber } from "../../store/edges";
import { useRef } from "react";
import { Label } from "@/components/ui/label";

const ChangePropertiesForAllEdges = () => {
  const [, setEdgesAllNumber] = useAtom(atomSetEdgesAllNumber);
  const [edges] = useAtom(atomGetEdges);

  const inputRefElasticity = useRef<HTMLInputElement>(null);
  const inputRefArea = useRef<HTMLInputElement>(null);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (inputRefElasticity.current && inputRefArea.current) {
      setEdgesAllNumber({
        elasticity: inputRefElasticity.current.valueAsNumber,
        area: inputRefArea.current.valueAsNumber,
      });
    }
  };
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-end">
      <div className="grid w-32 max-w-sm items-center gap-1.5">
        <Label htmlFor="elasticity">Elasticidad</Label>
        <Input
          type="number"
          ref={inputRefElasticity}
          id="elasticity"
          step={100000}
          defaultValue={edges[0].elasticity || 20000000}
        />
      </div>
      <div className="grid w-32 max-w-sm items-center gap-1.5">
        <Label htmlFor="area">Area</Label>
        <Input
          type="number"
          ref={inputRefArea}
          id="area"
          step={0.001}
          defaultValue={edges[0].area || 0.001}
        />
      </div>

      <Button onClick={handleClick}>Cambiar todos los campos</Button>
    </div>
  );
};

export default ChangePropertiesForAllEdges;
