export interface IFEM {
  femIX: number;
  femIY: number;
  femIZ: number;
  femJX: number;
  femJY: number;
  femJZ: number;
}
export const zeroFEM = {
  femIX: 0,
  femIY: 0,
  femIZ: 0,
  femJX: 0,
  femJY: 0,
  femJZ: 0,
};

const FEMTypesArray = [
  "distributed",
  "distributedIntermediate",
  "moment",
  "point",
];

interface IFEMInputBase {
  FEM: IFEM;
}

export interface IPropertiesPoint extends IFEMInputBase {
  load: number;
  position: number;
}

export interface IPropertiesDistributedUniformly extends IFEMInputBase {
  load: number;
}

export interface IPropertiesDistributedIntermediate extends IFEMInputBase {
  load: number;
  start: number;
  end: number;
}

export interface IPropertiesMoment extends IFEMInputBase {
  load: number;
  position: number;
}

export interface IPropertiesCustom extends IFEMInputBase {
  femIX: number;
  femIY: number;
  femIZ: number;
  femJX: number;
  femJY: number;
  femJZ: number;
}
