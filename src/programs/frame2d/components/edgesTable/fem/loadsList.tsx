import { atomGetFEM } from "@/programs/frame2d/store/fem/fem";
import { useAtom } from "jotai";
import PointLoad from "./loads/pointLoad";
import DistributedLoad from "./loads/distributedLoad";

interface Props {
  edgeIndex: number;
}

const LoadList = ({ edgeIndex }: Props) => {
  const [FEM] = useAtom(atomGetFEM);
  const currentFEM = FEM[edgeIndex];
  return (
    <div className="space-y-2">
      <div className="space-y-2">
        {currentFEM.loads.point.map((e, i) => (
          <PointLoad key={i} loadIndex={i} edgeIndex={edgeIndex} />
        ))}
      </div>

      <div className="space-y-2">
        {currentFEM.loads.distributed.map((e, i) => (
          <DistributedLoad key={i} loadIndex={i} edgeIndex={edgeIndex} />
        ))}
      </div>
    </div>
  );
};

export default LoadList;
