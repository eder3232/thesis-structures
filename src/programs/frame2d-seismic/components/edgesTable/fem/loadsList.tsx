import { useAtom } from "jotai";
import PointLoad from "./loads/pointLoad";
import DistributedLoad from "./loads/distributedLoad";
import { Separator } from "@/components/ui/separator";
import MomentLoad from "./loads/momentLoad";
import DistributedIntermediateLoad from "./loads/distributedIntermediateLoad";
import { ILoadCategoriesTypes } from "@/programs/frame2d-seismic/interfaces/loadCategories";
import { atomGetEdges } from "../../../store/edges";
import CustomLoad from "./loads/customLoad";

interface Props {
  edgeIndex: number;
  loadCategory: ILoadCategoriesTypes;
}

const LoadList = ({ edgeIndex, loadCategory }: Props) => {
  const [edges] = useAtom(atomGetEdges);
  const currentFEM = edges[edgeIndex]["fem"][loadCategory];
  return (
    <div className="space-y-2">
      <div className="space-y-2">
        {currentFEM.point.map((e, i) => (
          <PointLoad
            key={i}
            loadIndex={i}
            edgeIndex={edgeIndex}
            loadCategory={loadCategory}
          />
        ))}
      </div>

      <Separator />

      <div className="space-y-2">
        {currentFEM.distributedUniformly.map((e, i) => (
          <DistributedLoad
            key={i}
            loadIndex={i}
            edgeIndex={edgeIndex}
            loadCategory={loadCategory}
          />
        ))}
      </div>

      <Separator />

      <div className="space-y-2">
        {currentFEM.distributedIntermediate.map((e, i) => (
          <DistributedIntermediateLoad
            key={i}
            loadIndex={i}
            edgeIndex={edgeIndex}
            loadCategory={loadCategory}
          />
        ))}
      </div>

      <Separator />

      <div className="space-y-2">
        {currentFEM.custom.map((e, i) => (
          <CustomLoad
            key={i}
            loadIndex={i}
            edgeIndex={edgeIndex}
            loadCategory={loadCategory}
          />
        ))}
      </div>
    </div>
  );
};

export default LoadList;
