import { IEdgesGetData } from "../logic/edges";
import { ILocalArrays, IOrderDOF } from "../logic/frame2D";
import { IErrorLogic } from "./errors";

export interface IFrame2DResults {
  orderDOF: IOrderDOF[];
  locals: Map<string, ILocalArrays>;
  utils: {
    kGlobalHistory: {
      label: string;
      value: number[][];
    }[];
    internalForces: Map<
      string,
      {
        // internalForce: number;
        solution: {
          local: number[][];
          transform: number[][];
          u: number[][];
          internalForces: number[][];
          FEM: number[][];
        };
      }
    >;
    dofPointerInDataArray: Map<number, number>;
  };
  k: {
    global: number[][];
    krr: number[][];
    kru: number[][];
    kur: number[][];
    kuu: number[][];
  };
  f: {
    global: (number | string)[][];
    restricted: string[][];
    unrestricted: number[][];
    solved: number[][];
    globalSolved: number[][];
  };
  FEM: {
    global: number[][];
    restricted: number[][];
    unrestricted: number[][];
  };
  u: {
    global: (number | string)[][];
    restricted: number[][];
    unrestricted: string[][];
    solved: number[][];
    globalSolved: number[][];
  };
}

export type IStatus =
  | "preValidationError"
  | "verticesError"
  | "edgesError"
  | "inverseMatrixError"
  | "ok";

export const objectCases = {
  noSeismic: {
    label: "Sin carga sísmica",
  },
  seismicLeft: {
    label: "Fuerza sísmica hacia la izquierda",
  },
  seismicRight: {
    label: "Fuerza sísmica hacia la derecha",
  },
} as const;

export type ICasesType = keyof typeof objectCases;

export const arrayCases: ICasesType[] = Object.keys(
  objectCases,
) as ICasesType[];

export interface IResponseResults {
  status: IStatus;

  errors: IErrorLogic[];

  cases: {
    noSeismic: {
      data: IEdgesGetData;
      results: IFrame2DResults;
    };
    seismicLeft: {
      results: IFrame2DResults;

      data: IEdgesGetData;
    };
    seismicRight: {
      results: IFrame2DResults;

      data: IEdgesGetData;
    };
  };
}

export const createInitialData = () => ({
  vertices: new Map(),
  edges: new Map(),
  utils: {
    axisCoordinates: ["x", "y"] as const,
    axisDOF: ["x", "y", "z"] as const,
    restrictedDOF: 0,
    unrestrictedDOF: 0,
    totalDOF: 0,
  },
  settings: {
    userHasDefinedDOF: false,
  },
});

export const createInitialResults = () => ({
  locals: new Map(),
  orderDOF: [],
  utils: {
    kGlobalHistory: [],
    internalForces: new Map(),
    dofPointerInDataArray: new Map(),
  },
  k: {
    global: [],
    krr: [],
    kru: [],
    kur: [],
    kuu: [],
  },
  f: {
    global: [],
    restricted: [],
    unrestricted: [],
    solved: [],
    globalSolved: [],
  },
  FEM: {
    global: [],
    restricted: [],
    unrestricted: [],
  },
  u: {
    global: [],
    restricted: [],
    unrestricted: [],
    solved: [],
    globalSolved: [],
  },
});
