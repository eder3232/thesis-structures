import { atomGetFEM } from "@/programs/frame2d/store/fem/fem";
import { useAtom } from "jotai";
import PointLoad from "./loads/pointLoad";
import DistributedLoad from "./loads/distributedLoad";
import { Separator } from "@/components/ui/separator";
import MomentLoad from "./loads/momentLoad";
import DistributedIntermediateLoad from "./loads/distributedIntermediateLoad";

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

      <Separator />

      <div className="space-y-2">
        {currentFEM.loads.distributed.map((e, i) => (
          <DistributedLoad key={i} loadIndex={i} edgeIndex={edgeIndex} />
        ))}
      </div>

      <Separator />

      <div className="space-y-2">
        {currentFEM.loads.distributedIntermediate.map((e, i) => (
          <DistributedIntermediateLoad
            key={i}
            loadIndex={i}
            edgeIndex={edgeIndex}
          />
        ))}
      </div>

      <Separator />

      <div className="space-y-2">
        {currentFEM.loads.moment.map((e, i) => (
          <MomentLoad key={i} loadIndex={i} edgeIndex={edgeIndex} />
        ))}
      </div>
    </div>
  );
};

export default LoadList;
