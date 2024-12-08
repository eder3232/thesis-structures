import { zeroFEM } from "./fem";
import { ILoads } from "./loadTypes";

export interface IInputReactEdges {
  name: string;
  area: number;
  elasticity: number;
  inertia: number;
  from: string;
  to: string;
  id: string;
  fem: {
    dead: ILoads;
    live: ILoads;
    // total: IFEM;
  };
}
