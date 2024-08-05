import { useAtom } from "jotai";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import EderInput from "@/components/shared/utils/ederInput";

import {
  atomGetFEM,
  atomSetFEMCustomFEM,
} from "@/programs/frame2d/store/fem/fem";

interface Props {
  index: number;
}
const CustomFEM = ({ index }: Props) => {
  const [FEM] = useAtom(atomGetFEM);
  const [, setFEMCustomFEM] = useAtom(atomSetFEMCustomFEM);

  const currentFEM = FEM[index];
  return (
    <div className="space-y-2">
      <div
        className={cn(
          "flex w-auto flex-row gap-4 lg:flex-col",
          "[&_.containerDiv]:grid [&_.containerDiv]:w-32 [&_.containerDiv]:max-w-32 [&_.containerDiv]:items-center [&_.containerDiv]:gap-1.5",
        )}
      >
        <div className="flex min-w-min flex-col gap-2 lg:flex-row">
          <div className="containerDiv">
            <Label>Ix</Label>
            <EderInput
              value={currentFEM.customFEM.femIX}
              onChange={(value) =>
                setFEMCustomFEM({ field: "femIX", value, index })
              }
              disabled={!currentFEM.areUserInputCustomFEM}
            />
          </div>

          <div className="containerDiv">
            <Label>Iy</Label>
            <EderInput
              value={FEM[index].customFEM.femIY}
              onChange={(value) =>
                setFEMCustomFEM({ field: "femIY", value, index })
              }
              disabled={!currentFEM.areUserInputCustomFEM}
            />
          </div>

          <div className="containerDiv">
            <Label>Iz</Label>
            <EderInput
              value={FEM[index].customFEM.femIZ}
              onChange={(value) =>
                setFEMCustomFEM({ field: "femIZ", value, index })
              }
              disabled={!currentFEM.areUserInputCustomFEM}
            />
          </div>
        </div>

        <div className="flex min-w-min flex-col gap-2 lg:flex-row">
          <div className="containerDiv">
            <Label>Jx</Label>
            <EderInput
              value={FEM[index].customFEM.femJX}
              onChange={(value) =>
                setFEMCustomFEM({ field: "femJX", value, index })
              }
              disabled={!currentFEM.areUserInputCustomFEM}
            />
          </div>

          <div className="containerDiv">
            <Label>Jy</Label>
            <EderInput
              value={FEM[index].customFEM.femJY}
              onChange={(value) =>
                setFEMCustomFEM({ field: "femJY", value, index })
              }
              disabled={!currentFEM.areUserInputCustomFEM}
            />
          </div>

          <div className="containerDiv">
            <Label>Jz</Label>
            <EderInput
              value={FEM[index].customFEM.femJZ}
              onChange={(value) =>
                setFEMCustomFEM({ field: "femJZ", value, index })
              }
              disabled={!currentFEM.areUserInputCustomFEM}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomFEM;
