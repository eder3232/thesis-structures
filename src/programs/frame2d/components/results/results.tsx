import { useAtom } from "jotai";

import Image from "next/image";

import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";

import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import TypographyH3 from "@/components/typography/typography-h3";
import TypographyH4 from "@/components/typography/typography-h4";

import { Terminal } from "lucide-react";

import { atomGetResults } from "../../store/results";
import { atomGetAreRestrictedOnTop } from "../../store/areRestrictedsOnTop";

import Locals from "./locals/locals";
import OrderOfDof from "./orderOfDof";
import GlobalByStep from "./globalByStep";
import TwoDimensionalArray from "./shared/twoDimensionalArray";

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

            {/* Matriz de rigidez global por pasos*/}
            <div className="flex flex-col gap-2">
              <TypographyH3>
                Ensamblando de la matriz global de rigideces:
              </TypographyH3>

              <p>Proceso de ensamblado de la matriz global de rigideces.</p>

              <GlobalByStep
                kGlobalHistory={response.results.utils.kGlobalHistory}
              />
            </div>

            {/* Ecuación global de rigidez */}
            <div className="flex flex-col gap-2">
              <TypographyH3>
                Ecuación global de rigidez del sistema:
              </TypographyH3>

              <p>La ecuación global de rigidez tiene la siguiente forma:</p>
              <div className="ml-0 text-xl md:ml-8">
                <InlineMath math="\begin{bmatrix}F\end{bmatrix}=\begin{bmatrix}K\end{bmatrix} \cdot \begin{bmatrix}U\end{bmatrix} + \begin{bmatrix} F^E \end{bmatrix}" />
              </div>
              <p>
                Cuyos valores numéricos correspondientes son los siguientes:
              </p>

              <div className="relative overflow-auto">
                <div className="flex min-w-min items-center">
                  <TwoDimensionalArray
                    arr={response.results.f.global}
                    name={"fGlobal"}
                  />

                  <div className="mx-4 text-3xl">
                    <InlineMath math="=" />
                  </div>

                  <TwoDimensionalArray
                    arr={response.results.k.global}
                    name={"kGlobal"}
                  />

                  <div className="mx-4 text-3xl">
                    <InlineMath math="\cdot" />
                  </div>

                  <TwoDimensionalArray
                    arr={response.results.u.global}
                    name={"uGlobal"}
                  />

                  <div className="mx-4 text-3xl">
                    <InlineMath math="+" />
                  </div>

                  <TwoDimensionalArray
                    arr={response.results.FEM.global}
                    name={"uGlobal"}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default Results;
