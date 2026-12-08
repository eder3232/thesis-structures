import { useAtom, useSetAtom } from "jotai";
import { CommitTextInput } from "@/shared/structural/ui/commitInput";
import { atomModelAction } from "../../adapter/model";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { MinusCircle, PlusCircle } from "lucide-react";

import EderInput from "@/components/shared/utils/ederInputV4";

import {
  atomGetEdges,
  atomSetEdgesAddNewRow,
  atomSetEdgesDeleteRow,
  atomSetEdgesNumber,
  atomSetEdgesString,
} from "../../store/edges";
import { atomGetVertices } from "../../store/vertices";

import EdgesCombobox from "./edgesCombobox";

const EdgesTable = () => {
  const modelAction = useSetAtom(atomModelAction);
  const [edges] = useAtom(atomGetEdges);
  const [vertices] = useAtom(atomGetVertices);

  const [, setEdgesString] = useAtom(atomSetEdgesString);
  const [, setEdgesNumber] = useAtom(atomSetEdgesNumber);

  const [, setEdgesAddNewRow] = useAtom(atomSetEdgesAddNewRow);
  const [, setEdgesDeleteRow] = useAtom(atomSetEdgesDeleteRow);

  return (
    <div className="max-w-full overflow-x-auto overflow-y-visible md:max-w-min">
      <div className="rounded-lg bg-muted p-4">
        <Table className="border">
          <TableHeader>
            <TableRow className="[&>*]:py-1 [&>*]:text-center [&>.eder-head-text]:font-bold">
              <TableHead className="px-0 text-primary">
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => setEdgesAddNewRow(-1)}
                >
                  <PlusCircle className="m-auto" />
                </Button>
              </TableHead>

              <TableHead className="px-0">
                <Button
                  size="icon"
                  variant="outline"
                  disabled
                  className="disabled:text-muted-foreground"
                >
                  <MinusCircle className="m-auto" />
                </Button>
              </TableHead>

              <TableHead className="eder-head-text">Nombre</TableHead>

              <TableHead className="eder-head-text whitespace-nowrap">
                Viene de
              </TableHead>

              <TableHead className="eder-head-text whitespace-nowrap">
                Va hacia
              </TableHead>

              <TableHead className="eder-head-text">Elasticidad</TableHead>
              <TableHead className="eder-head-text">Area</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {edges.map((edge, index) => (
              <TableRow
                key={edge.id}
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
                    onClick={() => setEdgesAddNewRow(index)}
                  >
                    <PlusCircle className="m-auto" />
                  </Button>
                </TableCell>

                <TableCell className="text-center">
                  <Button
                    size="icon"
                    variant="outline"
                    className="text-primary"
                    onClick={() => setEdgesDeleteRow(index)}
                  >
                    <MinusCircle className="m-auto" />
                  </Button>
                </TableCell>

                <TableCell className="whitespace-nowrap text-left">
                  <CommitTextInput
                    ariaLabel="Nombre de la barra"
                    value={edge.name}
                    className="w-32"
                    onCommit={(name) =>
                      modelAction({ type: "updateMember", id: edge.id, name })
                    }
                  />
                </TableCell>
                <TableCell>
                  <EdgesCombobox
                    value={edge}
                    collection={vertices}
                    field="from"
                    index={index}
                  />
                </TableCell>
                <TableCell>
                  <EdgesCombobox
                    value={edge}
                    collection={vertices}
                    field="to"
                    index={index}
                  />
                </TableCell>

                <TableCell className="whitespace-nowrap text-left">
                  <EderInput
                    value={edge.elasticity}
                    onChange={(e) =>
                      setEdgesNumber({
                        field: "elasticity",
                        value: e,
                        index,
                      })
                    }
                  />
                </TableCell>

                <TableCell className="whitespace-nowrap text-left">
                  <EderInput
                    value={edge.area}
                    onChange={(e) =>
                      setEdgesNumber({
                        field: "area",
                        value: e,
                        index,
                      })
                    }
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default EdgesTable;
