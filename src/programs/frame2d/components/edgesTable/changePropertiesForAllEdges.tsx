import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAtom } from "jotai";
import {
  atomGetEdges,
  atomSetEdgesAllNumberBeams,
  atomSetEdgesAllNumberColumns,
} from "../../store/edges";
import { useRef } from "react";
import { Label } from "@/components/ui/label";

const ChangePropertiesForAllEdges = () => {
  const [, setEdgesAllNumberBeams] = useAtom(atomSetEdgesAllNumberBeams);
  const [, setEdgesAllNumberColumns] = useAtom(atomSetEdgesAllNumberColumns);
  const [edges] = useAtom(atomGetEdges);

  const inputRefBeamElasticity = useRef<HTMLInputElement>(null);
  const inputRefBeamArea = useRef<HTMLInputElement>(null);
  const inputRefBeamInertia = useRef<HTMLInputElement>(null);

  const inputRefColumnElasticity = useRef<HTMLInputElement>(null);
  const inputRefColumnArea = useRef<HTMLInputElement>(null);
  const inputRefColumnInertia = useRef<HTMLInputElement>(null);

  const handleClickBeam = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (
      inputRefBeamElasticity.current &&
      inputRefBeamArea.current &&
      inputRefBeamInertia.current
    ) {
      setEdgesAllNumberBeams({
        elasticity: inputRefBeamElasticity.current.valueAsNumber,
        area: inputRefBeamArea.current.valueAsNumber,
        inertia: inputRefBeamInertia.current.valueAsNumber,
      });
    }
  };

  const handleClickColumn = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (
      inputRefColumnElasticity.current &&
      inputRefColumnArea.current &&
      inputRefColumnInertia.current
    ) {
      setEdgesAllNumberColumns({
        elasticity: inputRefColumnElasticity.current.valueAsNumber,
        area: inputRefColumnArea.current.valueAsNumber,
        inertia: inputRefColumnInertia.current.valueAsNumber,
      });
    }
  };
  return (
    <div className="flex flex-col space-y-2">
      {/* Beams */}

      <span className="text-xl font-bold">
        Puedes cambiar las propiedades de todas las vigas o columnas aquí:
      </span>

      <span>Cambiar propiedades para todas las vigas:</span>
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end">
        <div className="grid w-32 max-w-sm items-center gap-1.5">
          <Label htmlFor="elasticity">Elasticidad</Label>
          <Input
            type="number"
            ref={inputRefBeamElasticity}
            id="elasticity"
            step={100000}
            defaultValue={edges[0].elasticity || 20000000}
          />
        </div>
        <div className="grid w-32 max-w-sm items-center gap-1.5">
          <Label htmlFor="area">Area</Label>
          <Input
            type="number"
            ref={inputRefBeamArea}
            id="area"
            step={0.001}
            defaultValue={edges[0].area || 0.001}
          />
        </div>
        <div className="grid w-32 max-w-sm items-center gap-1.5">
          <Label htmlFor="area">Inercia</Label>
          <Input
            type="number"
            ref={inputRefBeamInertia}
            id="inertia"
            step={0.001}
            defaultValue={edges[0].area || 0.001}
          />
        </div>

        <Button onClick={handleClickBeam}>Cambiar todos los campos</Button>
      </div>

      {/* Columns */}

      <span>Cambiar propiedades para todas las columnas:</span>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-end">
        <div className="grid w-32 max-w-sm items-center gap-1.5">
          <Label htmlFor="elasticityColumn">Elasticidad</Label>
          <Input
            type="number"
            ref={inputRefColumnElasticity}
            id="elasticityColumn"
            step={100000}
            defaultValue={edges[0].elasticity || 20000000}
          />
        </div>
        <div className="grid w-32 max-w-sm items-center gap-1.5">
          <Label htmlFor="area">Area</Label>
          <Input
            type="number"
            ref={inputRefColumnArea}
            id="area"
            step={0.001}
            defaultValue={edges[0].area || 0.001}
          />
        </div>
        <div className="grid w-32 max-w-sm items-center gap-1.5">
          <Label htmlFor="area">Inercia</Label>
          <Input
            type="number"
            ref={inputRefColumnInertia}
            id="inertia"
            step={0.001}
            defaultValue={edges[0].area || 0.001}
          />
        </div>

        <Button onClick={handleClickColumn}>Cambiar todos los campos</Button>
      </div>
    </div>
  );
};

export default ChangePropertiesForAllEdges;
