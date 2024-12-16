import { atom } from "jotai";
import { atomGetErrors } from "../errors/errors";
import { atomGetVertices } from "../vertices";
import { atomGetEdges } from "../edges";
import { ICoordinate3D } from "../../interfaces/utils";
import { atomGetResults } from "../results";

type IStatus = "prevalidationError" | "ok";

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

interface IResponse {
  status: IStatus;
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
  forces: IForce[];
  reactions: IReaction[];
}

export const atomGetGraph = atom<IResponse>((get) => {
  const response: IResponse = {
    status: "ok",
    points: [],
    lines: [],
    forces: [],
    reactions: [],
  };

  const getErrors = get(atomGetErrors);

  if (getErrors.length > 0) {
    response.status = "prevalidationError";
    return response;
  }

  const results = get(atomGetResults);

  const edges = results.cases.noSeismic.data.edges;
  // const vertices = get(atomGetVertices)
  const vertices = results.cases.noSeismic.data.vertices;

  response.points = Array.from(vertices.values()).map((vertex) => ({
    name: vertex.id,
    coordinates3d: [vertex.coordinates.x, vertex.coordinates.y, 0],
  }));

  response.lines = Array.from(edges.values()).map((edge) => {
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

  const forces: IForce[] = [];
  //Para los cosenos directores tenemos que:
  // z = 0, mirando hacia arriba
  // z = 90, mirando hacia la izquierda
  // z = 180, mirando hacia abajo
  // z = 270, mirando hacia la derecha
  // O sea parte del eje

  Array.from(vertices.values()).map((vertex) => {
    const obj: IForce = {
      forceValue: 0,
      applicationPoint: [vertex.coordinates.x, vertex.coordinates.y, 0],
      directorCosines: [0, 0, 0],
    };
    if (vertex.forces.x !== 0) {
      obj.forceValue = vertex.forces.x;
      if (vertex.forces.x > 0) {
        obj.directorCosines = [0, 0, 270];
      } else {
        obj.directorCosines = [0, 0, 90];
      }
      forces.push(obj);
    }
  });
  Array.from(vertices.values()).map((vertex) => {
    const obj: IForce = {
      forceValue: 0,
      applicationPoint: [vertex.coordinates.x, vertex.coordinates.y, 0],
      directorCosines: [0, 0, 0],
    };

    if (vertex.forces.y !== 0) {
      obj.forceValue = vertex.forces.y;
      if (vertex.forces.y > 0) {
        obj.directorCosines = [0, 0, 0];
      } else {
        obj.directorCosines = [0, 0, 180];
      }
      forces.push(obj);
    }
  });

  response.forces = forces;

  const reactions: IReaction[] = [];

  Array.from(vertices.values()).map((vertex) => {
    let existSupport = true;
    const obj: IReaction = {
      reactionType: "rollerSuport",
      applicationPoint: [vertex.coordinates.x, vertex.coordinates.y, 0],
      directorCosines: [0, 0, 0],
    };
    if (vertex.isRestrained.x && vertex.isRestrained.y) {
      obj.reactionType = "articulatedSuport";
    } else if (vertex.isRestrained.x) {
      obj.directorCosines = [0, 0, 90];
    } else if (vertex.isRestrained.y) {
      obj.directorCosines = [0, 0, 0];
    } else {
      existSupport = false;
    }

    if (existSupport) reactions.push(obj);
  });

  response.reactions = reactions;

  return response;
});
