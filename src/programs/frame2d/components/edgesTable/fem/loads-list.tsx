import { atomGetFEM } from "@/programs/frame2d/store/fem/fem";
import { useAtom } from "jotai";
import PointLoad from "./loads/point-load";

interface Props {
  edgeIndex: number;
}

const LoadList = ({ edgeIndex }: Props) => {
  const [FEM] = useAtom(atomGetFEM);
  const currentFEM = FEM[edgeIndex];
  return (
    <div className="space-y-2">
      {currentFEM.loads.point.map((e, i) => (
        <PointLoad key={i} loadIndex={i} edgeIndex={edgeIndex} />
      ))}
    </div>
  );
};

export default LoadList;
