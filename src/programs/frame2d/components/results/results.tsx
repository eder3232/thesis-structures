import { useAtom } from "jotai";

import Image from "next/image";

import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";

import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import TypographyH3 from "@/components/typography/typography-h3";

import { Terminal } from "lucide-react";

import { atomGetResults } from "../../store/results";
import { atomGetAreRestrictedOnTop } from "../../store/areRestrictedsOnTop";

import Locals from "./locals/locals";

const Results = () => {
  const [response] = useAtom(atomGetResults);
  const [areRestrictedOnTop] = useAtom(atomGetAreRestrictedOnTop);

  console.log("asdf");
  console.log(response);

  return (
    <div className="flex flex-col gap-2">
      {response.status !== "prevalidationError" &&
        response.status !== "verticesError" &&
        response.status !== "edgesError" && (
          <div className="flex flex-col gap-4">
            {/* Matrices locales de rigidez */}
            <div className="flex flex-col gap-2">
              <TypographyH3>
                Matrices locales de rigidez de cada elemento:
              </TypographyH3>

              <p>
                Selecciona las matrices que deseas visualizar, o desactiva la
                siguiente opción para no ver ninguna:
              </p>

              <Locals locals={response.results.locals} />
            </div>
          </div>
        )}
    </div>
  );
};

export default Results;
