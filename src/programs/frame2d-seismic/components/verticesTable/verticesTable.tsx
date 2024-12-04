import { useAtom } from "jotai";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { Edit, MinusCircle, PlusCircle } from "lucide-react";

import { atomGetAreDofDefinedByUser } from "../../store/areDofDefinedByUser";
import {
  atomGetVertices,
  atomSetVerticesAddNewRow,
  atomSetVerticesDeleteRow,
  atomSetVerticesNumber,
  atomSetVerticesString,
  atomSetVerticesSwitchRestricted,
} from "../../store/vertices";

import SpecialConditions from "./specialConditions";
import EderInput from "@/components/shared/utils/ederInput";
import Forces from "./forces";
import Displacements from "./displacements";

const VerticesTable = () => {
  const [vertices] = useAtom(atomGetVertices);
  const [areDofDefinedByUser] = useAtom(atomGetAreDofDefinedByUser);

  const [, setVerticesString] = useAtom(atomSetVerticesString);
  const [, setVerticesNumber] = useAtom(atomSetVerticesNumber);
  // const [, setVerticesBoolean] = useAtom(atomSetVerticesBoolean)
  const [, setVerticesSwitchRestricted] = useAtom(
    atomSetVerticesSwitchRestricted,
  );

  const [, setVerticesAddNewRow] = useAtom(atomSetVerticesAddNewRow);
  const [, setVerticesDeleteRow] = useAtom(atomSetVerticesDeleteRow);
  return (
    <div className="max-w-full overflow-x-auto overflow-y-visible md:max-w-min">
      <div className="rounded-lg bg-muted p-4">
        <Table className="border">
          <TableHeader>
            <TableRow className="[&>*]:py-1 [&>*]:text-center [&>.eder-head-text]:font-bold">
              <TableHead />
              <TableHead />
              <TableHead className="eder-head-text" rowSpan={2}>
                Nombre
              </TableHead>
              <TableHead className="eder-head-text" colSpan={2}>
                Coordenadas
              </TableHead>
              <TableHead className="eder-head-text" colSpan={2}>
                Fuerzas
              </TableHead>
              <TableHead className="eder-head-text" colSpan={1}>
                Desplazamientos
              </TableHead>
              <TableHead className="eder-head-text" colSpan={3}>
                Restringido
              </TableHead>
              {/* <TableHead className="eder-head-text" rowSpan={2}>
                Condiciones especiales
              </TableHead> */}
              {areDofDefinedByUser && (
                <TableHead className="eder-head-text" colSpan={2}>
                  Grado de libertad
                </TableHead>
              )}
            </TableRow>
            <TableRow className="[&>*]:py-1 [&>*]:text-center [&>.eder-head-text]:font-bold">
              <TableHead className="px-0 text-primary">
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => setVerticesAddNewRow(-1)}
                >
                  <PlusCircle className="m-auto" />
                </Button>
              </TableHead>

              <TableHead className="px-0">
                <Button
                  size="icon"
                  variant="outline"
                  className="disabled:text-muted-foreground"
                  disabled
                >
                  <MinusCircle className="m-auto" />
                </Button>
              </TableHead>

              {/* <TableHead className="eder-head-text"></TableHead> */}
              {/* Coordenadas */}
              <TableHead className="eder-head-text">x</TableHead>
              <TableHead className="eder-head-text">y</TableHead>
              {/* Fuerza */}
              <TableHead className="eder-head-text">
                <Edit className="m-auto h-6 w-6 text-primary" />
              </TableHead>
              <TableHead className="eder-head-text bg-destructive/90 text-destructive-foreground">
                Sismo(x)
              </TableHead>
              {/* Desplazamiento */}
              <TableHead className="eder-head-text">
                <Edit className="m-auto h-6 w-6 text-primary" />
              </TableHead>
              {/* Restringido */}
              <TableHead className="eder-head-text">x</TableHead>
              <TableHead className="eder-head-text">y</TableHead>
              <TableHead className="eder-head-text">z</TableHead>

              {areDofDefinedByUser && (
                <>
                  <TableHead className="eder-head-text">x</TableHead>
                  <TableHead className="eder-head-text">y</TableHead>
                  <TableHead className="eder-head-text">z</TableHead>
                </>
              )}
            </TableRow>
          </TableHeader>

          <TableBody>
            {vertices.map((vertex, index) => (
              <TableRow
                key={vertex.id}
                className={cn(
                  "[&>*]:px-1 [&>*]:py-1",
                  "[&>.eder-result]:text-right",
                )}
              >
                <TableCell className="text-center">
                  <Button
                    size="icon"
                    variant="outline"
                    className="text-primary"
                    onClick={() => setVerticesAddNewRow(index)}
                  >
                    <PlusCircle className="m-auto" />
                  </Button>
                </TableCell>

                <TableCell className="text-center">
                  <Button
                    size="icon"
                    variant="outline"
                    className="text-primary"
                  >
                    <MinusCircle
                      className="m-auto"
                      onClick={() => setVerticesDeleteRow(index)}
                    />
                  </Button>
                </TableCell>

                <TableCell className="whitespace-nowrap text-left">
                  <Input
                    type="text"
                    defaultValue={vertex.name}
                    className="w-32"
                    onBlur={(e) =>
                      setVerticesString({
                        field: "name",
                        value: e.target.value,
                        index,
                      })
                    }
                  />
                </TableCell>

                {/* Coordinates */}
                <TableCell className="whitespace-nowrap text-left">
                  <EderInput
                    value={vertex.coordinateX}
                    onChange={(value) =>
                      setVerticesNumber({
                        field: "coordinateX",
                        value,
                        index,
                      })
                    }
                  />
                </TableCell>
                <TableCell className="whitespace-nowrap text-left">
                  <EderInput
                    value={vertex.coordinateY}
                    onChange={(value) =>
                      setVerticesNumber({
                        field: "coordinateY",
                        value,
                        index,
                      })
                    }
                  />
                </TableCell>

                {/* Forces */}
                <TableCell className="whitespace-nowrap text-left">
                  <Forces indexColumn={index} />
                </TableCell>

                <TableCell className="whitespace-nowrap text-left">
                  <EderInput
                    className="bg-destructive/10 focus-visible:ring-destructive"
                    value={vertex.seismicForce}
                    onChange={(value) =>
                      setVerticesNumber({
                        field: "seismicForce",
                        value,
                        index,
                      })
                    }
                  />
                </TableCell>

                {/* Displacements */}
                <TableCell className="whitespace-nowrap text-center">
                  <Displacements indexColumn={index} />
                </TableCell>

                {/* Restricted */}
                <TableCell className="text-center">
                  <Checkbox
                    checked={vertex.isRestrictedX}
                    onCheckedChange={() =>
                      setVerticesSwitchRestricted({
                        axis: "x",
                        index,
                      })
                    }
                  />
                </TableCell>
                <TableCell className="text-center">
                  <Checkbox
                    checked={vertex.isRestrictedY}
                    onCheckedChange={() =>
                      setVerticesSwitchRestricted({
                        axis: "y",
                        index,
                      })
                    }
                  />
                </TableCell>
                <TableCell className="text-center">
                  <Checkbox
                    checked={vertex.isRestrictedZ}
                    onCheckedChange={() =>
                      setVerticesSwitchRestricted({
                        axis: "z",
                        index,
                      })
                    }
                  />
                </TableCell>
                {/* 
                <TableCell className="text-center">
                  <SpecialConditions
                    index={index}
                    valueX={vertex.isRestrictedX}
                    valueZ={vertex.isRestrictedZ}
                  />
                </TableCell> */}

                {areDofDefinedByUser && (
                  <>
                    <TableCell className="whitespace-nowrap text-left">
                      <EderInput
                        value={vertex.userDOFX}
                        onChange={(value) =>
                          setVerticesNumber({
                            field: "userDOFX",
                            value,
                            index,
                          })
                        }
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-left">
                      <EderInput
                        value={vertex.userDOFY}
                        onChange={(value) =>
                          setVerticesNumber({
                            field: "userDOFY",
                            value,
                            index,
                          })
                        }
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-left">
                      <EderInput
                        value={vertex.userDOFZ}
                        onChange={(value) =>
                          setVerticesNumber({
                            field: "userDOFZ",
                            value,
                            index,
                          })
                        }
                      />
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {/* <pre>{JSON.stringify(vertices, null, 2)}</pre> */}
      </div>
    </div>
  );
};

export default VerticesTable;
