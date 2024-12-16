// Lo que se necesita para graficar un diagrama de fuerza cortante es:

// un conjunto de coordenadas x, y, donde las coordenadas x son pasos de la longitud de la barra y las coordenadas y son los valores de fuerza cortante en cada paso.

// este átomo sera un átomo del tipo getter, ya que revisara los resultados, primero validando si los resultados son correctos

// luego, si los resultados son correctos, se encargara de obtener los valores de fuerza cortante en cada paso y las coordenadas x, y para graficar el diagrama de fuerza cortante

import { atom } from "jotai";
import { atomGetErrors } from "../../../errors/errors";
import { atomGetVertices } from "../../../vertices";
import {
  atomGetTotalForces,
  atomGetEdgeComputedAttributes,
  atomGetEdges,
} from "../../../edges";
import { ICoordinate3D } from "../../../../interfaces/utils";
import { atomGetResults } from "../../../results";
import { computeMoment, IComputeMoment } from "./computeMoment";
import { arrayCases } from "../../../../interfaces/results";

type IStatus = "preValidationError" | "ok";

export type IForce = {
  forceValue: number;
  applicationPoint: ICoordinate3D;
  directorCosines: ICoordinate3D;
};

export type IReaction = {
  reactionType: "rollerSuport" | "articulatedSuport";
  applicationPoint: ICoordinate3D;
  directorCosines: ICoordinate3D;
};

interface IResponseCase {
  points: Array<{
    name: string;
    coordinates3d: ICoordinate3D;
  }>;
  lines: Array<{
    name: string;
    coordinates3dName: ICoordinate3D;
    coordinates3dFrom: ICoordinate3D;
    coordinates3dTo: ICoordinate3D;
  }>;
  diagrams: IComputeMoment;
}

interface IResponse {
  status: IStatus;
  cases: {
    noSeismic: IResponseCase;
    seismicLeft: IResponseCase;
    seismicRight: IResponseCase;
  };
}

const createInitialResponse = (): IResponse => ({
  status: "ok",
  cases: {
    noSeismic: {
      points: [],
      lines: [],
      diagrams: [],
    },
    seismicLeft: {
      points: [],
      lines: [],
      diagrams: [],
    },
    seismicRight: {
      points: [],
      lines: [],
      diagrams: [],
    },
  },
});

export const atomGetGraphMoment = atom<IResponse>((get) => {
  const response: IResponse = createInitialResponse();
  const getErrors = get(atomGetErrors);

  if (getErrors.length > 0) {
    response.status = "preValidationError";
    return response;
  }

  const totalForces = get(atomGetTotalForces);

  const results = get(atomGetResults);

  arrayCases.forEach((e) => {
    const edges = results["cases"][e].data.edges;
    const vertices = results["cases"][e].data.vertices;

    response["cases"][e].points = Array.from(vertices.values()).map(
      (vertex) => ({
        name: vertex.id,
        coordinates3d: [vertex.coordinates.x, vertex.coordinates.y, 0],
      }),
    );

    response["cases"][e].lines = Array.from(edges.values()).map((edge) => {
      const xFrom = edge.coordinates.i.x;
      const zFrom = edge.coordinates.i.y;
      const xTo = edge.coordinates.j.x;
      const zTo = edge.coordinates.j.y;

      const interpValue = 0.25;

      const xText = xFrom + interpValue * (xTo - xFrom);
      const zText = zFrom + interpValue * (zTo - zFrom);
      return {
        name: edge.id,
        coordinates3dName: [xText, zText, 0],
        coordinates3dFrom: [xFrom, zFrom, 0],
        coordinates3dTo: [xTo, zTo, 0],
      };
    });

    const edgesReact = get(atomGetEdges);

    const shears = computeMoment({
      results: results["cases"][e],
      edgesReact,
      // maxEdgeLength,
    });

    response["cases"][e].diagrams = shears;
  });

  return response;
});
