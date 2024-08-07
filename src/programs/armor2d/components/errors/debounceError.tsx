import { useAtom } from "jotai";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import { AlertCircle } from "lucide-react";

import { atomGetEdgesErrors } from "../../store/errors/edgesErrors";
import { atomGetDebounceError } from "../../store/errors/debounce";

const DebounceError = () => {
  const [errors] = useAtom(atomGetDebounceError);

  return (
    <div className="flex flex-col gap-2">
      {errors.map((error, index) => (
        <Alert
          key={index}
          variant={error.severity}
          className="w-80 md:w-[600px]"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{error.name}</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ))}
    </div>
  );
};

export default DebounceError;
