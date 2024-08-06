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
import OrderOfDof from "./orderOfDof";

const Results = () => {
  const [response] = useAtom(atomGetResults);
  const [areRestrictedOnTop] = useAtom(atomGetAreRestrictedOnTop);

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

            {/* Orden de los grados de libertad */}
            <div className="flex flex-col gap-2">
              <TypographyH3>Orden de los grados de libertad:</TypographyH3>

              <p>El orden de los grados de libertad es el siguiente:</p>
              <p>
                El programa tomará en cuenta el orden de los grados de libertad
                para el ordenamiento si es que se ingresaron en la tabla, de lo
                contrario, se tomará el orden por defecto.
              </p>
              <p>
                Puedes invertir el orden, haciendo que los grados de libertad
                restringidos estén en la parte superior o en la parte inferior
                con la opción inicial de los resultados.
              </p>

              <OrderOfDof orderOfDof={response.results.orderDOF} />
            </div>
          </div>
        )}
    </div>
  );
};

export default Results;
