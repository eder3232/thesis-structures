import { useState } from "react";

import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import TypographyH4 from "@/components/typography/typography-h4";

import { ILocalArrays } from "../../../logic/frame2D";

import TwoDimensionalArray from "../shared/twoDimensionalArray";
import TwoDimensionalArrayForLocalsInGlobal from "./twoDimensionalArrayForLocalsInGlobal";

interface Props {
  locals: Map<string, ILocalArrays>;
}

const Locals = ({ locals }: Props) => {
  const [showLocal, setShowLocal] = useState({
    transform: true,
    transformTransposed: true,
    local: true,
    global: true,
    tableDOFInternal: true,
    tableDOFUser: true,
    //Cambiar a true, false solo para desarrollo
    all: true,
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Selectores de matrices locales: */}

      <div className="flex items-center space-x-2">
        <Switch
          className="data-[state=checked]:bg-warning"
          checked={showLocal.all}
          onCheckedChange={() =>
            setShowLocal({
              transform: !showLocal.transform,
              transformTransposed: !showLocal.transformTransposed,
              local: !showLocal.local,
              global: !showLocal.global,
              tableDOFInternal: !showLocal.tableDOFInternal,
              tableDOFUser: !showLocal.tableDOFUser,
              all: !showLocal.all,
            })
          }
          id="withoutEa_localCoordinates"
        />
        <Label htmlFor="withoutEa_localCoordinates" className="font-bold">
          Mostrar matrices locales de rigidez de cada elemento.
        </Label>
      </div>

      {showLocal.all && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <TypographyH4>Matrices locales de rigidez:</TypographyH4>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={showLocal.local}
                  onCheckedChange={() =>
                    setShowLocal({
                      ...showLocal,
                      local: !showLocal.local,
                    })
                  }
                  id="withoutEa_localCoordinates"
                />
                <Label htmlFor="withoutEa_localCoordinates">
                  Matriz local de rigidez en coordenadas locales.
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={showLocal.global}
                  onCheckedChange={() =>
                    setShowLocal({
                      ...showLocal,
                      global: !showLocal.global,
                    })
                  }
                  id="local_localCoordinates"
                />
                <Label htmlFor="local_localCoordinates">
                  Matriz local de rigidez en coordenadas globales.
                </Label>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <TypographyH4>Matrices de transformación:</TypographyH4>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={showLocal.transform}
                  onCheckedChange={() =>
                    setShowLocal({
                      ...showLocal,
                      transform: !showLocal.transform,
                    })
                  }
                  id="transform"
                />
                <Label htmlFor="transform">Matriz de transformación.</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={showLocal.transformTransposed}
                  onCheckedChange={() =>
                    setShowLocal({
                      ...showLocal,
                      transformTransposed: !showLocal.transformTransposed,
                    })
                  }
                  id="transformTransposed"
                />
                <Label htmlFor="transformTransposed">
                  Matriz de transformación transpuesta.
                </Label>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <p>Para cada barra tenemos:</p>
            {Array.from(locals).map(([key, value], index) => (
              <div key={index} className="flex flex-col gap-4">
                <TypographyH4>Barra: {key}</TypographyH4>

                {showLocal.local && (
                  <div className="flex flex-col gap-4">
                    <p>Matriz local de rigidez en coordenadas locales:</p>
                    <div className="relative overflow-x-auto">
                      <div className="flex min-w-min items-center">
                        <div className="mx-4 text-3xl">
                          <InlineMath math={`kLocal_{${key}}`} />
                        </div>

                        <div className="mx-4 whitespace-nowrap text-3xl">
                          <InlineMath math={`= E \\times A`} />
                        </div>
                        <TwoDimensionalArray
                          arr={value.local}
                          name="L - L"
                          caption="Matriz local de rigidez en coordenadas locales"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {(showLocal.transform || showLocal.transformTransposed) && (
                  <div className="flex flex-col gap-4">
                    <p>
                      Matrices de transformación para pasar de coordenadas
                      locales a globales:
                    </p>
                    <div className="relative overflow-x-auto">
                      <div className="flex min-w-min flex-col gap-4">
                        {showLocal.transform && (
                          <div className="flex items-center gap-4">
                            <div className="mx-4 whitespace-nowrap text-3xl">
                              <InlineMath
                                math={`
                                A
                                =
                                \\begin{bmatrix}
                                C_x & 0\\\\
                                C_y & 0\\\\
                                0 & C_x\\\\
                                0 & C_y
                                \\end{bmatrix}
                                =
                                `}
                              />
                            </div>
                            <TwoDimensionalArray
                              arr={value.transform}
                              name="A"
                              caption="Matriz de transformación"
                            />
                          </div>
                        )}

                        {showLocal.transformTransposed && (
                          <div className="flex items-center gap-4">
                            <div className="mx-4 whitespace-nowrap text-3xl">
                              <InlineMath
                                math={`
                                A^T
                                =
                                \\begin{bmatrix}
                                C_x & C_y & 0 & 0\\\\
                                0 & 0 & C_x & C_y\\\\
                                \\end{bmatrix}
                                =
                                `}
                              />
                            </div>
                            <TwoDimensionalArray
                              arr={value.transformTransposed}
                              name={<InlineMath math={`A^T `} />}
                              caption="Matriz de transformación transpuesta"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {showLocal.global && (
                  <div className="flex flex-col gap-4">
                    <p>Matriz local de rigidez en coordenadas globales:</p>
                    <div className="relative overflow-x-auto">
                      <div className="flex min-w-min items-center">
                        <div className="mx-4 text-3xl">
                          <InlineMath math={`kGlobal_{${key}}`} />
                        </div>

                        <div className="mx-4 whitespace-nowrap text-3xl">
                          <InlineMath math={`=`} />
                        </div>
                        <TwoDimensionalArray
                          arr={value.global}
                          name="L - G"
                          caption="Matriz local de rigidez en coordenadas globales"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* <pre className="whitespace-pre-wrap">
              {JSON.stringify(value.tableDOF, null, 2)}
            </pre> */}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Locals;
