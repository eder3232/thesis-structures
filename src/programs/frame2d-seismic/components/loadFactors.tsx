import { Input } from "@/components/ui/input";
import { useAtom } from "jotai";
import { atomGetSetFactorDead, atomGetSetFactorLive } from "../store/factors";
import { Label } from "@/components/ui/label";

const LoadFactors = () => {
  const [getFactorDead, setFactorDead] = useAtom(atomGetSetFactorDead);
  const [getFactorLive, setFactorLive] = useAtom(atomGetSetFactorLive);

  return (
    <div className="flex flex-col gap-4">
      <div>Cuales son los factores de las cargas:</div>
      <div className="flex justify-start">
        <div className="grid w-36 items-center gap-1.5">
          <Label>Carga muerta</Label>
          <Input
            value={getFactorDead}
            onChange={(e) => setFactorDead(e.target.valueAsNumber)}
            className="w-32"
          />
        </div>
        <div className="grid w-36 items-center gap-1.5">
          <Label>Carga viva</Label>
          <Input
            value={getFactorLive}
            onChange={(e) => setFactorLive(e.target.valueAsNumber)}
            className="w-32"
          />
        </div>
      </div>
    </div>
  );
};

export default LoadFactors;
