import { atom } from "jotai";

import { IErrorLogic } from "../interfaces/errors";
import { IOrderDOF, ILocalArrays } from "../logic/frame2D";

import { Vertices } from "../logic/vertices";
import { Edges, IEdgesGetData } from "../logic/edges";
import { Frame2D } from "../logic/frame2D";

import { atomGetVertices } from "./vertices";
import { atomGetEdges } from "./edges";
import { atomGetEdgesErrors } from "./errors/edgesErrors";
import { atomGetAreRestrictedOnTop } from "./areRestrictedsOnTop";
import { atomGetAreDofDefinedByUser } from "./areDofDefinedByUser";

interface IFrame2DResults {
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

type IStatus =
  | "prevalidationError"
  | "verticesError"
  | "edgesError"
  | "inverseMatrixError"
  | "ok";

export interface IResponseResults {
  status: IStatus;

  errors: IErrorLogic[];

  results: IFrame2DResults;

  data: IEdgesGetData;
}

export const atomGetResults = atom<IResponseResults>((get) => {
  const response: IResponseResults = {
    status: "ok",
    errors: [],
    data: {
      vertices: new Map(),
      edges: new Map(),
      utils: {
        axisCoordinates: ["x", "y"],
        axisDOF: ["x", "y", "z"],
        restrictedDOF: 0,
        unrestrictedDOF: 0,
        totalDOF: 0,
      },
      settings: {
        userHasDefinedDOF: false,
      },
    },
    results: {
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
    },
  };

  let status: IStatus = "ok";

  const errors = get(atomGetEdgesErrors);

  // Si hay errores no se calculan los resultados
  if (errors.length > 0) {
    status = "prevalidationError";
    return response;
  }

  const verticesData = get(atomGetVertices);
  const edgesData = get(atomGetEdges);
  const areRestrictedOnTop = get(atomGetAreRestrictedOnTop);
  const areDofDefinedByUser = get(atomGetAreDofDefinedByUser);

  // Creando la instancia de clase Vertices

  // Se entiende que los vertices han sido validados, pero la clase vertices, realiza sus propias validaciones, asi que se controlan estos errores en caso ocurran.

  const vertices = new Vertices({
    userHasDefinedDOF: areDofDefinedByUser,
  });

  verticesData.map((vertex) => {
    try {
      vertices.add({
        id: vertex.name,
        coordinates: {
          x: vertex.coordinateX,
          y: vertex.coordinateY,
        },
        forces: {
          x: vertex.forceX,
          y: vertex.forceY,
          z: vertex.forceZ,
        },
        displacements: {
          x: vertex.displacementX,
          y: vertex.displacementY,
          z: vertex.displacementZ,
        },
        isRestrained: {
          x: vertex.isRestrictedX,
          y: vertex.isRestrictedY,
          z: vertex.isRestrictedZ,
        },
        userDOF: { x: vertex.userDOFX, y: vertex.userDOFY, z: vertex.userDOFZ },
        springs: {
          x: vertex.springX,
          y: vertex.springY,
          z: vertex.springZ,
        },
      });
    } catch (e) {
      if (e instanceof Error) {
        status = "verticesError";
        response.errors.push({
          name: "Error en la lógica al agregar un nudo",
          message: `Ha ocurrido un error al agregar el nudo ${vertex.name}: ${e.message}`,
          typeError: "logic",
          errorCode: "e300",
          severity: "error",
        });
      }
    }
  });

  // Creando la instancia de clase Edges

  const edges = new Edges(vertices.getData());

  edgesData.map((edge) => {
    try {
      edges.add({
        id: edge.name,
        from: edge.from,
        to: edge.to,
        area: edge.area,
        elasticity: edge.elasticity,
        inertia: edge.inertia,
        fixedEndMoments: {
          i: {
            x: edge.femIX,
            y: edge.femIY,
            z: edge.femIZ,
          },
          j: {
            x: edge.femJX,
            y: edge.femJY,
            z: edge.femJZ,
          },
        },
      });
    } catch (e) {
      if (e instanceof Error) {
        status = "edgesError";
        response.errors.push({
          name: "Error en la lógica al agregar una barra",
          message: `Ha ocurrido un error al agregar la barra ${edge.name}: ${e.message}`,
          typeError: "logic",
          errorCode: "e301",
          severity: "error",
        });
      }
    }
  });

  // Si hay errores no se calculan los resultados
  if (status !== "ok") {
    response.status = status;
    return response;
  }

  response.data.vertices = edges.getData().vertices;
  response.data.edges = edges.getData().edges;
  response.data.utils = edges.getData().utils;
  response.data.settings = edges.getData().settings;

  // Creando la instancia de clase Armor2D

  const frame2D = new Frame2D(edges.getData());

  response.results.locals = frame2D.generateLocals();

  frame2D.generateDataArray();

  response.results.orderDOF = frame2D.generateOrderOfDOF({
    isRestrictedAbove: areRestrictedOnTop,
  });

  response.results.utils.dofPointerInDataArray =
    frame2D.generateDOFPointerInDataArray();

  const responseKGlobal = frame2D.buildGlobal();

  response.results.k.global = responseKGlobal.kGlobal;

  response.results.utils.kGlobalHistory = responseKGlobal.record;

  const responseForces = frame2D.buildForces();

  response.results.f.global = responseForces.global;
  response.results.f.restricted = responseForces.restricted;
  response.results.f.unrestricted = responseForces.unrestricted;

  const responseFEM = frame2D.buildForcesFixedEndMoments();
  response.results.FEM.global = responseFEM.global;
  response.results.FEM.restricted = responseFEM.restricted;
  response.results.FEM.unrestricted = responseFEM.unrestricted;

  const responseDisplacements = frame2D.buildDisplacements();

  response.results.u.global = responseDisplacements.global;
  response.results.u.restricted = responseDisplacements.restricted;
  response.results.u.unrestricted = responseDisplacements.unrestricted;

  const responseSplitGlobal = frame2D.splitGlobal();

  response.results.k.krr = responseSplitGlobal.krr;
  response.results.k.kru = responseSplitGlobal.kru;
  response.results.k.kur = responseSplitGlobal.kur;
  response.results.k.kuu = responseSplitGlobal.kuu;

  const { ok, message, uuSolved } = frame2D.solveDisplacements();

  if (ok) {
    response.results.u.solved = uuSolved;
    response.results.f.solved = frame2D.solveForces();

    response.results.f.globalSolved = frame2D.joinGlobalForces();
    response.results.u.globalSolved = frame2D.joinGlobalDisplacements();
    frame2D.addDisplacementForEachEdge(); //TODO FALTA COMPLETAR

    response.results.utils.internalForces = frame2D.calculateInternalForces();
  } else {
    response.status = "inverseMatrixError";
    response.errors.push({
      name: "Error en la lógica al resolver el sistema de ecuaciones",
      message: message,
      typeError: "logic",
      errorCode: "e302",
      severity: "error",
    });
  }

  // response.results.

  return response;
});
