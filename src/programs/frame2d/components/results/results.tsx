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
import Graphic2DShear from "../graphs/graphShear/graphic2Dshear";
import Graphic2DMoment from "../graphs/graphMoment/graphic2Dmoment";
import Shear from "./graphsForEachEdge/shear";
import Moment from "./graphsForEachEdge/moment";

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
                    name={<InlineMath math="F_{Global}" />}
                  />

                  <div className="mx-4 text-3xl">
                    <InlineMath math="=" />
                  </div>

                  <TwoDimensionalArray
                    arr={response.results.k.global}
                    name={<InlineMath math="K_{Global}" />}
                  />

                  <div className="mx-4 text-3xl">
                    <InlineMath math="\cdot" />
                  </div>

                  <TwoDimensionalArray
                    arr={response.results.u.global}
                    name={<InlineMath math="U_{Global}" />}
                  />

                  <div className="mx-4 text-3xl">
                    <InlineMath math="+" />
                  </div>

                  <TwoDimensionalArray
                    arr={response.results.FEM.global}
                    name={<InlineMath math="F^E" />}
                  />
                </div>
              </div>
            </div>

            {/* Separando la ecuación global de rigidez: */}
            <div className="flex flex-col gap-2">
              <TypographyH3>
                Separando la ecuación global de rigidez:
              </TypographyH3>

              <p>
                Se puede definir la ecuación matricial de rigidez de una forma
                más reducida:
              </p>
              {areRestrictedOnTop ? (
                <div className="ml-0 text-xl md:ml-8">
                  <InlineMath
                    math="\begin{bmatrix} F_r\\F_u \end{bmatrix}
                      =
                      \begin{bmatrix} K_{rr} & K_{ru} \\ K_{ur} & K_{uu} \end{bmatrix}
                      \cdot 
                      \begin{bmatrix} U_r\\U_u \end{bmatrix} + \begin{bmatrix} F_r^E\\ F_u^E \end{bmatrix}                      
                      "
                  />
                </div>
              ) : (
                <div className="ml-0 text-xl md:ml-8">
                  <InlineMath
                    math="\begin{bmatrix} F_u\\F_r \end{bmatrix}
                      =
                      \begin{bmatrix} K_{uu} & K_{ur} \\ K_{ru} & K_{rr} \end{bmatrix}
                      \cdot 
                      \begin{bmatrix} U_u\\U_r \end{bmatrix}"
                  />
                </div>
              )}

              <p>Se forman las siguientes matrices de rigidez:</p>

              <div className="relative overflow-auto">
                <div className="flex min-w-min items-center">
                  <div
                    className={cn("flex flex-col gap-4", {
                      "flex-col-reverse": areRestrictedOnTop,
                    })}
                  >
                    <TwoDimensionalArray
                      arr={response.results.f.unrestricted}
                      name={"Fu"}
                    />
                    <TwoDimensionalArray
                      arr={response.results.f.restricted}
                      name={"Fr"}
                    />
                  </div>
                  <div className="mx-4 text-2xl">
                    <InlineMath math="=" />
                  </div>
                  <div>
                    {areRestrictedOnTop ? (
                      <div className="flex items-center gap-x-4">
                        <div className="flex flex-col gap-4">
                          <TwoDimensionalArray
                            arr={response.results.k.krr}
                            name={"Krr"}
                          />
                          <TwoDimensionalArray
                            arr={response.results.k.kur}
                            name={"Kur"}
                          />
                        </div>
                        <div className="flex flex-col gap-4">
                          <TwoDimensionalArray
                            arr={response.results.k.kru}
                            name={"Kru"}
                          />
                          <TwoDimensionalArray
                            arr={response.results.k.kuu}
                            name={"Kuu"}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="flex">
                        <div className="flex flex-col gap-4">
                          <TwoDimensionalArray
                            arr={response.results.k.kuu}
                            name={"Kuu"}
                          />
                          <TwoDimensionalArray
                            arr={response.results.k.kru}
                            name={"Kru"}
                          />
                        </div>
                        <div className="flex flex-col gap-4">
                          <TwoDimensionalArray
                            arr={response.results.k.kur}
                            name={"Kur"}
                          />
                          <TwoDimensionalArray
                            arr={response.results.k.krr}
                            name={"Krr"}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mx-4 text-2xl">
                    <InlineMath math="\cdot" />
                  </div>

                  <div
                    className={cn("flex flex-col gap-4 overflow-x-auto", {
                      "flex-col-reverse": areRestrictedOnTop,
                    })}
                  >
                    <TwoDimensionalArray
                      arr={response.results.u.unrestricted}
                      name={"Uu"}
                    />
                    <TwoDimensionalArray
                      arr={response.results.u.restricted}
                      name={"Ur"}
                    />
                  </div>

                  <div className="mx-4 text-2xl">
                    <InlineMath math="+" />
                  </div>

                  <div
                    className={cn("flex flex-col gap-4 overflow-x-auto", {
                      "flex-col-reverse": areRestrictedOnTop,
                    })}
                  >
                    <TwoDimensionalArray
                      arr={response.results.FEM.unrestricted}
                      name={<InlineMath math="F_u^E" />}
                    />
                    <TwoDimensionalArray
                      arr={response.results.FEM.restricted}
                      name={<InlineMath math="F_r^E" />}
                    />
                  </div>
                </div>
              </div>

              {response.status === "inverseMatrixError" && (
                <Alert className="my-2 w-80 md:w-[600px]">
                  <Terminal className="h-4 w-4" />
                  <AlertTitle>
                    Error en la resolución del sistema de ecuaciones
                  </AlertTitle>
                  <AlertDescription>
                    No se pudo resolver el sistema de ecuaciones. Esto puede
                    deberse a que la matriz de rigidez global no es invertible.
                  </AlertDescription>
                </Alert>
              )}

              {response.status !== "inverseMatrixError" && (
                <div className="flex flex-col gap-4">
                  {/* Solución de desplazamientos */}
                  <div className="flex flex-col gap-2">
                    <TypographyH3>
                      Solución de los desplazamientos no restringidos:
                    </TypographyH3>
                    <p>
                      Se resuelve el sistema de ecuaciones matricial para
                      obtener los desplazamientos.
                    </p>

                    <div className="ml-0 whitespace-nowrap text-xl md:ml-8">
                      <InlineMath
                        math="\begin{bmatrix} U_u \end{bmatrix}
                        =
                        \begin{bmatrix} K_{uu} \end{bmatrix}^{-1}
                        \cdot
                        \{
                          \begin{bmatrix} F_u \end{bmatrix}
                          -
                          \begin{bmatrix} F_u^E \end{bmatrix}
                          -
                          \begin{bmatrix} K_{ur} \end{bmatrix}
                          \cdot
                          \begin{bmatrix} U_r \end{bmatrix}
                        \} 
                        "
                      />
                    </div>
                    <p>Entonces se tiene la siguiente ecuación:</p>

                    <div className="relative overflow-auto">
                      <div className="flex min-w-min items-center">
                        <TwoDimensionalArray
                          arr={response.results.u.unrestricted}
                          name={<InlineMath math="U_u" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="=" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.k.kuu}
                          name={<InlineMath math="K_{uu}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="^{-1}" />
                        </div>

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="\cdot \{" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.f.unrestricted}
                          name={<InlineMath math="F_u" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="-" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.FEM.unrestricted}
                          name={<InlineMath math="F_u^E" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="-" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.k.kur}
                          name={<InlineMath math="K_{ur}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="\cdot" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.u.unrestricted}
                          name={<InlineMath math="U_{r}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="\}" />
                        </div>
                      </div>
                    </div>

                    <p>Resolviendo se obtiene:</p>

                    <div className="relative overflow-auto">
                      <div className="flex min-w-min items-center">
                        <TwoDimensionalArray
                          arr={response.results.u.unrestricted}
                          name={<InlineMath math="U_{u}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="=" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.u.solved}
                          name={<InlineMath math="U_{u}Solved" />}
                          decimals={6}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Solución de fuerzas */}
                  <div className="flex flex-col gap-2">
                    <TypographyH3>
                      Solución de las fuerzas restringidas:
                    </TypographyH3>
                    <p>
                      Se despeja de la ecuación global de rigidez las fuerzas
                      restringidas:
                    </p>

                    <div className="ml-0 whitespace-nowrap text-xl md:ml-8">
                      <InlineMath
                        math="\begin{bmatrix} F_r \end{bmatrix}
                          =
                          \begin{bmatrix} K_{ru} \end{bmatrix}
                          \cdot
                          \begin{bmatrix} U_{u} \end{bmatrix}
                          +
                          \begin{bmatrix} K_{rr} \end{bmatrix}
                          \cdot
                          \begin{bmatrix} U_{r} \end{bmatrix}
                          +
                          \begin{bmatrix} F_{r}^E \end{bmatrix}
                          "
                      />
                    </div>
                    <p>Entonces se tiene la siguiente ecuación:</p>

                    <div className="relative overflow-auto">
                      <div className="flex min-w-min items-center">
                        <TwoDimensionalArray
                          arr={response.results.f.restricted}
                          name={<InlineMath math="F_{r}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="=" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.k.kru}
                          name={<InlineMath math="K_{ru}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="\cdot" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.u.solved}
                          name={<InlineMath math="U_{u}Solved" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="+" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.k.krr}
                          name={<InlineMath math="K_{rr}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="\cdot" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.u.restricted}
                          name={<InlineMath math="U_{r}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="+" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.FEM.restricted}
                          name={<InlineMath math="F_{r}^E" />}
                        />
                      </div>
                    </div>

                    <p>Resolviendo se obtiene:</p>

                    <div className="relative overflow-auto">
                      <div className="flex min-w-min items-center">
                        <TwoDimensionalArray
                          arr={response.results.f.restricted}
                          name={<InlineMath math="F_{r}" />}
                        />

                        <div className="mx-4 whitespace-nowrap text-2xl">
                          <InlineMath math="=" />
                        </div>

                        <TwoDimensionalArray
                          arr={response.results.f.solved}
                          name={<InlineMath math="F_{r}Solved" />}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Fuerzas internas */}
                  <div className="flex flex-col gap-4">
                    <TypographyH3>
                      Fuerzas internas de cada elemento:
                    </TypographyH3>
                    <p>
                      Se obtienen las fuerzas internas de cada elemento con los
                      desplazamientos obtenidos.
                    </p>

                    {Array.from(response.results.utils.internalForces).map(
                      ([key, value]) => (
                        <div key={key} className="my-6 space-y-4">
                          <TypographyH4>
                            Fuerzas internas del elemento: {key}
                          </TypographyH4>

                          <div className="relative overflow-auto">
                            <div className="flex min-w-min items-center">
                              <div className="mx-4 whitespace-nowrap text-2xl">
                                <InlineMath
                                  math={`[\\overline{F}]_{${key}}=[\\overline{K}]_{${key}} \\times [A] \\times [U]_{${key}} + [\\overline{F}^E]_{${key}}=`}
                                />
                              </div>
                              <TwoDimensionalArray
                                arr={value.solution.local}
                                name={
                                  <InlineMath
                                    math={`\\overline{K}_{${key}} `}
                                  />
                                }
                              />

                              <div className="mx-4 whitespace-nowrap text-2xl">
                                <InlineMath math="\times" />
                              </div>

                              <TwoDimensionalArray
                                arr={value.solution.transform}
                                // name={`A^T_{${key}} `}
                                name={<InlineMath math={`A_{${key}} `} />}
                              />

                              <div className="mx-4 whitespace-nowrap text-2xl">
                                <InlineMath math="\times" />
                              </div>

                              <TwoDimensionalArray
                                arr={value.solution.u}
                                name={<InlineMath math={`U_{${key}} `} />}
                              />

                              <div className="mx-4 whitespace-nowrap text-2xl">
                                <InlineMath math="+" />
                              </div>

                              <TwoDimensionalArray
                                arr={value.solution.FEM}
                                name={
                                  <InlineMath
                                    math={`\\overline{F}_{${key}}^E`}
                                  />
                                }
                              />

                              <div className="mx-4 whitespace-nowrap text-2xl">
                                <InlineMath math="=" />
                              </div>

                              <TwoDimensionalArray
                                arr={value.solution.internalForces}
                                name={
                                  <InlineMath
                                    math={`\\overline{F}_{${key}} `}
                                  />
                                }
                              />
                            </div>
                          </div>

                          <div className="space-y-4">
                            <p>Diagrama de fuerza cortante:</p>
                            <Shear edge={key} />
                            <p>Diagrama de momento flector:</p>
                            <Moment edge={key} />
                          </div>
                        </div>
                      ),
                    )}
                  </div>

                  {/* Gráficos */}
                  <div className="flex flex-col gap-4">
                    <TypographyH3>Gráficos:</TypographyH3>

                    <p>Gráficos de los resultados:</p>

                    <div className="flex flex-col gap-6">
                      <TypographyH4>Diagrama de fuerza cortante:</TypographyH4>
                      <Graphic2DShear />
                    </div>

                    <div className="flex flex-col gap-6">
                      <TypographyH4>Diagrama de momento flector:</TypographyH4>
                      <Graphic2DMoment />
                    </div>

                    {/* <div className="flex flex-col gap-6">
                <TypographyH4>Gráfico de deformaciones:</TypographyH4>
                <Graph2DDeformed />
              </div> */}
                  </div>

                  <p className="text-xl font-bold">Fin de los resultados!</p>
                </div>
              )}
            </div>
          </div>
        )}
    </div>
  );
};

export default Results;
