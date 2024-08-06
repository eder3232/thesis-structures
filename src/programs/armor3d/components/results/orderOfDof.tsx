import { useAtom } from "jotai";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { IOrderDOF } from "../../logic/armor3D";

import { atomGetAreDofDefinedByUser } from "../../store/areDofDefinedByUser";

interface Props {
  orderOfDof: IOrderDOF[];
}

const OrderOfDof = ({ orderOfDof }: Props) => {
  const [areDofDefinedByUser] = useAtom(atomGetAreDofDefinedByUser);
  return (
    <div className="max-w-min overflow-x-auto">
      <div className="rounded-lg bg-muted p-2">
        <Table className="table-auto">
          <TableCaption>Orden de los grados de libertad</TableCaption>
          <TableHeader>
            <TableRow>
              <TableCell>Grado de libertad</TableCell>
              <TableCell>Restringido</TableCell>
              <TableCell>Interno</TableCell>
              {areDofDefinedByUser && <TableHead>Usuario</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody className="[&_td]:whitespace-nowrap">
            {orderOfDof.map((dof, key) => (
              <TableRow key={key}>
                <TableCell>{dof.name}</TableCell>
                <TableCell className="text-center">
                  {dof.isRestricted ? "Si" : "No"}
                </TableCell>
                <TableCell className="text-center">
                  {dof.dof_internal}
                </TableCell>
                {areDofDefinedByUser && (
                  <TableCell className="text-center">{dof.dof_user}</TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default OrderOfDof;
