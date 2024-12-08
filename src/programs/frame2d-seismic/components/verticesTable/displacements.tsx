import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ArrowDownFromLine, Calculator, Move, MoveDown } from "lucide-react";
import {
  atomGetVertices,
  atomSetVerticesNumberWithFieldAndAxis,
} from "../../store/vertices";
import { useAtom } from "jotai";
import { AxisDOFArray } from "../../interfaces/axis";
import EderInput from "@/components/shared/utils/ederInput";

interface Props {
  indexColumn: number;
}

const Displacements = ({ indexColumn }: Props) => {
  const [, setVerticesNumberWithFieldAndAxis] = useAtom(
    atomSetVerticesNumberWithFieldAndAxis,
  );
  const [vertices] = useAtom(atomGetVertices);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="border border-primary hover:bg-primary/10"
          // disabled={edgesErrors.length > 0 || verticesErrors.length > 0}
        >
          <Calculator className="h-6 w-6 text-primary" />
          <ArrowDownFromLine className="h-6 w-6" />
        </Button>
      </DialogTrigger>
      <DialogContent className="w-full lg:max-w-[250px]">
        <DialogHeader>
          <DialogTitle>Desplazamientos:</DialogTitle>
          <DialogDescription className="mt-4"></DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-2">
          {AxisDOFArray.map((axis) => (
            <div
              key={axis}
              className="mx-2 flex items-center gap-4 rounded border p-2"
            >
              <p>{axis}</p>
              <EderInput
                className="w-32"
                value={vertices[indexColumn]["displacements"][axis]}
                onChange={(value) =>
                  setVerticesNumberWithFieldAndAxis({
                    index: indexColumn,
                    field: "displacements",
                    axis,
                    value,
                  })
                }
              />
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Displacements;
