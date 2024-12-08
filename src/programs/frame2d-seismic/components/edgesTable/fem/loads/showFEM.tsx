import {
  ILoadCategoriesTypes,
  loadCategoriesObject,
} from "@/programs/frame2d-seismic/interfaces/loadCategories";
import { IFEM } from "@/programs/frame2d/interfaces/fem";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  atomGetFactorDead,
  atomGetFactorLive,
} from "@/programs/frame2d-seismic/store/factors";
import { useAtom } from "jotai";

interface Props {
  data: IFEM;
  loadCategory: ILoadCategoriesTypes;
}

const ShowFEM = ({ data, loadCategory }: Props) => {
  const decimals = 2;
  const [factorDead] = useAtom(atomGetFactorDead);
  const [factorLive] = useAtom(atomGetFactorLive);

  let factor: number;
  if (loadCategory === "dead") {
    factor = factorDead;
  } else if (loadCategory === "live") {
    factor = factorLive;
  } else {
    factor = 1;
  }

  const amplified = {
    femIX: data.femIX * factor,
    femIY: data.femIY * factor,
    femIZ: data.femIZ * factor,
    femJX: data.femJX * factor,
    femJY: data.femJY * factor,
    femJZ: data.femJZ * factor,
  };
  return (
    <Tabs defaultValue="normal" className="w-[400px]">
      <TabsContent value="normal">
        <Table>
          <TableCaption>
            <span>Momentos de empotramiento perfecto.</span>
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px] text-center" />
              <TableHead className="w-[100px] text-center">x</TableHead>
              <TableHead className="w-[100px] text-center">y</TableHead>
              <TableHead className="w-[100px] text-center">z</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="text-center">I</TableCell>
              <TableCell className="text-right">
                {data.femIX.toFixed(decimals)}
              </TableCell>
              <TableCell className="text-right">
                {data.femIY.toFixed(decimals)}
              </TableCell>
              <TableCell className="text-right">
                {" "}
                {data.femIZ.toFixed(decimals)}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="text-center">J</TableCell>
              <TableCell className="text-right">
                {data.femJX.toFixed(decimals)}
              </TableCell>
              <TableCell className="text-right">
                {data.femJY.toFixed(decimals)}
              </TableCell>
              <TableCell className="text-right">
                {data.femJZ.toFixed(decimals)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TabsContent>
      <TabsContent value="amplified">
        <Table>
          <TableCaption>
            <span>Factor de amplificación: {factor}</span>
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px] text-center" />
              <TableHead className="w-[100px] text-center">x</TableHead>
              <TableHead className="w-[100px] text-center">y</TableHead>
              <TableHead className="w-[100px] text-center">z</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="text-center">I</TableCell>
              <TableCell className="text-right">
                {amplified.femIX.toFixed(decimals)}
              </TableCell>
              <TableCell className="text-right">
                {amplified.femIY.toFixed(decimals)}
              </TableCell>
              <TableCell className="text-right">
                {" "}
                {amplified.femIZ.toFixed(decimals)}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="text-center">J</TableCell>
              <TableCell className="text-right">
                {amplified.femJX.toFixed(decimals)}
              </TableCell>
              <TableCell className="text-right">
                {amplified.femJY.toFixed(decimals)}
              </TableCell>
              <TableCell className="text-right">
                {amplified.femJZ.toFixed(decimals)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TabsContent>
      <TabsList className="mt-2 grid w-full grid-cols-2">
        <TabsTrigger value="normal">Normal</TabsTrigger>
        <TabsTrigger value="amplified">Amplificada</TabsTrigger>
      </TabsList>
    </Tabs>
  );
};

export default ShowFEM;
