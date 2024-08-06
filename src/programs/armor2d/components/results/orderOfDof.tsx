import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { IOrderDOF } from "../../logic/armor2D";

interface Props {
  orderOfDof: IOrderDOF[];
}
const OrderOfDof = ({ orderOfDof }: Props) => {
  return (
    <div className="max-w-min overflow-x-auto">
      <div className="rounded-lg bg-muted p-2">
        <Table className="table-auto">
          <TableCaption>Orden de los grados de libertad</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Grado de libertad</TableHead>
              <TableHead>Restringido</TableHead>
              <TableHead>Interno</TableHead>
              <TableHead>Usuario</TableHead>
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
                <TableCell className="text-center">{dof.dof_user}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default OrderOfDof;
