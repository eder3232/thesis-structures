import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  atomGetCurrentShowFEM,
  atomSetCurrentShowFEM,
} from "../../../../store/fem/currentShowFEM";

import { useAtom } from "jotai";

const CurrentShowFEM = () => {
  const [getCurrentShowFEM] = useAtom(atomGetCurrentShowFEM);
  const [, setCurrentShowFEM] = useAtom(atomSetCurrentShowFEM);

  return (
    <Select
      defaultValue="total"
      value={getCurrentShowFEM}
      onValueChange={(value) =>
        setCurrentShowFEM(value as "total" | "dead" | "live")
      }
    >
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Selecciona un tipo de carga" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value="dead">Carga Muerta</SelectItem>
          <SelectItem value="live">Carga Viva</SelectItem>
          <SelectItem value="total">Carga Total</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};

export default CurrentShowFEM;
