import {
  IFEM,
  IPropertiesDistributedIntermediate,
  IPropertiesDistributedUniformly,
  IPropertiesPoint,
  IPropertiesMoment,
  zeroFEM,
  IPropertiesCustom,
} from "./fem";

export interface ILoads {
  // total: IFEM;
  point: IPropertiesPoint[];
  distributedUniformly: IPropertiesDistributedUniformly[];
  distributedIntermediate: IPropertiesDistributedIntermediate[];
  moment: IPropertiesMoment[];
  custom: IPropertiesCustom[];
}

const keysOfILoads = [
  "point",
  "distributedUniformly",
  "distributedIntermediate",
  "moment",
  "custom",
] as const;

export type ILoadsType = (typeof keysOfILoads)[number];

export const ILoadsArray: ILoadsType[] = [...keysOfILoads] as const;

export const zeroLoads = {
  total: zeroFEM,
  point: [],
  distributedUniformly: [],
  distributedIntermediate: [],
  moment: [],
  custom: [],
};
