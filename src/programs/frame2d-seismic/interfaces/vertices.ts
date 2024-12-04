import { IAxisCoordinates, IAxisDOF } from "../interfaces/axis";

export interface IInputReactVertices {
  name: string;
  coordinateX: number;
  coordinateY: number;
  forces: {
    dead: IAxisDOF<number>;
    live: IAxisDOF<number>;
  };
  seismicForce: number;
  displacements: IAxisDOF<number>;
  isRestrictedX: boolean;
  isRestrictedY: boolean;
  isRestrictedZ: boolean;
  springX: number;
  springY: number;
  springZ: number;
  userDOFX: number;
  userDOFY: number;
  userDOFZ: number;
  id: string;
}

export interface IInputVertices {
  name: string;
  coordinates: IAxisCoordinates<number>;
  forces: IAxisDOF<number>;
  displacements: IAxisDOF<number>;
  isRestricted: IAxisDOF<boolean>;
  springs: IAxisDOF<number>;
  userDOF: IAxisDOF<number>;
  id: string;
}
