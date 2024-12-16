import { atom } from "jotai";

import { IErrorLogic } from "../interfaces/errors";
import { IOrderDOF, ILocalArrays } from "../logic/frame2D";

import { IInputVertex, Vertices } from "../logic/vertices";
import { Edges, IEdgesGetData, IInputEdge } from "../logic/edges";
import { Frame2D } from "../logic/frame2D";

import { atomGetVertices } from "./vertices";
import { atomGetEdges, atomGetTotalForces } from "./edges";
import { atomGetEdgesErrors } from "./errors/edgesErrors";
import { atomGetAreRestrictedOnTop } from "./areRestrictedsOnTop";
import { atomGetAreDofDefinedByUser } from "./areDofDefinedByUser";
import { atomGetErrors } from "./errors/errors";
import { loadCategoriesArray } from "../interfaces/loadCategories";
import { AxisDOFArray } from "../interfaces/axis";
import { produce } from "immer";
import {
  arrayCases,
  createInitialData,
  createInitialResults,
  IResponseResults,
  IStatus,
} from "../interfaces/results";

export const atomGetResults = atom((get) => {
  const response: IResponseResults = {
    status: "ok",
    errors: [],
    cases: {
      noSeismic: {
        data: createInitialData(),
        results: createInitialResults(),
      },
      seismicLeft: {
        data: createInitialData(),
        results: createInitialResults(),
      },
      seismicRight: {
        data: createInitialData(),
        results: createInitialResults(),
      },
    },
  };

  let status: IStatus = "ok";

  const errors = get(atomGetErrors);

  // Si hay errores no se calculan los resultados
  if (errors.length > 0) {
    status = "preValidationError";
    return response;
  }

  const verticesData = get(atomGetVertices);
  const edgesData = get(atomGetEdges);
  const totalForces = get(atomGetTotalForces);
  const areRestrictedOnTop = get(atomGetAreRestrictedOnTop);
  const areDofDefinedByUser = get(atomGetAreDofDefinedByUser);

  //casting de datos

  const dataVerticesBase: IInputVertex[] = verticesData.map((v) => ({
    id: v.name,
    coordinates: {
      x: v.coordinateX,
      y: v.coordinateY,
    },
    forces: {
      x: loadCategoriesArray.reduce((a, c) => a + v.forces[c].x, 0),
      y: loadCategoriesArray.reduce((a, c) => a + v.forces[c].y, 0),
      z: loadCategoriesArray.reduce((a, c) => a + v.forces[c].z, 0),
    },
    displacements: {
      x: v.displacements.x,
      y: v.displacements.y,
      z: v.displacements.z,
    },
    isRestrained: {
      x: v.isRestricted.x,
      y: v.isRestricted.y,
      z: v.isRestricted.z,
    },
    springs: {
      x: v.springs.x,
      y: v.springs.y,
      z: v.springs.z,
    },
    userDOF: {
      x: v.userDOF.x,
      y: v.userDOF.y,
      z: v.userDOF.z,
    },
  }));

  const dataVerticesLeft: IInputVertex[] = structuredClone(
    dataVerticesBase,
  ).map((e, i) =>
    produce(e, (draft) => {
      draft.forces.x -= verticesData[i].seismicForce;
    }),
  );

  const dataVerticesRight: IInputVertex[] = structuredClone(
    dataVerticesBase,
  ).map((e, i) =>
    produce(e, (draft) => {
      draft.forces.x += verticesData[i].seismicForce;
    }),
  );

  const objectDataVertices = {
    noSeismic: dataVerticesBase,
    seismicLeft: dataVerticesLeft,
    seismicRight: dataVerticesRight,
  } as const;

  const dataEdgesBase: IInputEdge[] = edgesData.map((edge, i) => ({
    id: edge.name,
    area: edge.area,
    elasticity: edge.elasticity,
    inertia: edge.inertia,
    from: edge.from,
    to: edge.to,
    fixedEndMoments: {
      i: {
        x: totalForces[i].total.femIX,
        y: totalForces[i].total.femIY,
        z: totalForces[i].total.femIZ,
      },
      j: {
        x: totalForces[i].total.femJX,
        y: totalForces[i].total.femJY,
        z: totalForces[i].total.femJZ,
      },
    },
  }));

  const objectDataEdges = {
    noSeismic: structuredClone(dataEdgesBase),
    seismicRight: structuredClone(dataEdgesBase),
    seismicLeft: structuredClone(dataEdgesBase),
  } as const;

  //Ejecutando para cada caso:
  arrayCases.forEach((currentCase) => {
    const vertices = new Vertices({
      userHasDefinedDOF: areDofDefinedByUser,
    });

    objectDataVertices[currentCase].forEach((vertex, i) => {
      try {
        vertices.add(objectDataVertices[currentCase][i]);
      } catch (e) {
        if (e instanceof Error) {
          status = "verticesError";
          response.errors.push({
            name: "Error en la lógica al agregar un nudo",
            message: `Ha ocurrido un error al agregar el nudo ${vertex.id}: ${e.message}`,
            typeError: "logic",
            errorCode: "e300",
            severity: "error",
          });
        }
      }
    });

    const edges = new Edges(vertices.getData());

    objectDataEdges[currentCase].forEach((edge, i) => {
      try {
        edges.add(objectDataEdges[currentCase][i]);
      } catch (e) {
        if (e instanceof Error) {
          status = "edgesError";
          response.errors.push({
            name: "Error en la lógica al agregar una barra",
            message: `Ha ocurrido un error al agregar la barra ${edge.id}: ${e.message}`,
            typeError: "logic",
            errorCode: "e301",
            severity: "error",
          });
        }
      }
    });

    if (status !== "ok") {
      response.status = status;
      return response;
    }
    const edgesGetData = structuredClone(edges.getData());

    response["cases"][currentCase].data.vertices = edgesGetData.vertices;
    response["cases"][currentCase].data.edges = edgesGetData.edges;
    response["cases"][currentCase].data.utils = edgesGetData.utils;
    response["cases"][currentCase].data.settings = edgesGetData.settings;

    // Creando la instancia de clase Armor2D

    const frame2D = new Frame2D(edgesGetData);

    response["cases"][currentCase].results.locals = frame2D.generateLocals();

    frame2D.generateDataArray();

    response["cases"][currentCase].results.orderDOF =
      frame2D.generateOrderOfDOF({
        isRestrictedAbove: areRestrictedOnTop,
      });

    response["cases"][currentCase].results.utils.dofPointerInDataArray =
      frame2D.generateDOFPointerInDataArray();

    const responseKGlobal = frame2D.buildGlobal();

    response["cases"][currentCase].results.k.global = responseKGlobal.kGlobal;

    response["cases"][currentCase].results.utils.kGlobalHistory =
      responseKGlobal.record;

    const responseForces = frame2D.buildForces();

    response["cases"][currentCase].results.f.global = responseForces.global;
    response["cases"][currentCase].results.f.restricted =
      responseForces.restricted;
    response["cases"][currentCase].results.f.unrestricted =
      responseForces.unrestricted;

    const responseFEM = frame2D.buildForcesFixedEndMoments();
    response["cases"][currentCase].results.FEM.global = responseFEM.global;
    response["cases"][currentCase].results.FEM.restricted =
      responseFEM.restricted;
    response["cases"][currentCase].results.FEM.unrestricted =
      responseFEM.unrestricted;

    const responseDisplacements = frame2D.buildDisplacements();

    response["cases"][currentCase].results.u.global =
      responseDisplacements.global;
    response["cases"][currentCase].results.u.restricted =
      responseDisplacements.restricted;
    response["cases"][currentCase].results.u.unrestricted =
      responseDisplacements.unrestricted;

    const responseSplitGlobal = frame2D.splitGlobal();

    response["cases"][currentCase].results.k.krr = responseSplitGlobal.krr;
    response["cases"][currentCase].results.k.kru = responseSplitGlobal.kru;
    response["cases"][currentCase].results.k.kur = responseSplitGlobal.kur;
    response["cases"][currentCase].results.k.kuu = responseSplitGlobal.kuu;

    const { ok, message, uuSolved } = frame2D.solveDisplacements();

    if (ok) {
      response["cases"][currentCase].results.u.solved = uuSolved;
      response["cases"][currentCase].results.f.solved = frame2D.solveForces();

      response["cases"][currentCase].results.f.globalSolved =
        frame2D.joinGlobalForces();
      response["cases"][currentCase].results.u.globalSolved =
        frame2D.joinGlobalDisplacements();
      frame2D.addDisplacementForEachEdge(); //TODO FALTA COMPLETAR

      response["cases"][currentCase].results.utils.internalForces =
        frame2D.calculateInternalForces();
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
  });

  return response;
});
