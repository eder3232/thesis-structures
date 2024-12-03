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

const Displacements = () => {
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
          <div className="mx-2 flex items-center gap-4 rounded border p-2">
            <p>x</p>
            <Input className="w-32" />
          </div>
          <div className="mx-2 flex items-center gap-4 rounded border p-2">
            <p>y</p>
            <Input className="w-32" />
          </div>
          <div className="mx-2 flex items-center gap-4 rounded border p-2">
            <p>z</p>
            <Input className="w-32" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Displacements;
