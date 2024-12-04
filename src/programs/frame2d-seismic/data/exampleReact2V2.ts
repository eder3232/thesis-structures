import { v4 as uuidv4 } from "uuid";
import { IInputReactVertices } from "../interfaces/vertices";
import { IInputReactEdges } from "../interfaces/edges";

export const initialVerticesData: IInputReactVertices[] = [
  {
    name: "v1",
    coordinateX: 0,
    coordinateY: 0,
    forces: {
      dead: {
        x: 0,
        y: 0,
        z: 0,
      },
      live: {
        x: 0,
        y: 0,
        z: 0,
      },
    },
    seismicForce: 0,
    displacements: {
      x: 0,
      y: 0,
      z: 0,
    },
    isRestrictedX: true,
    isRestrictedY: true,
    isRestrictedZ: true,
    springX: 0,
    springY: 0,
    springZ: 0,
    userDOFX: 1,
    userDOFY: 2,
    userDOFZ: 3,
    id: uuidv4(),
  },
  {
    name: "v2",
    coordinateX: 0,
    coordinateY: 3.5,
    forces: {
      dead: {
        x: 0,
        y: 0,
        z: 0,
      },
      live: {
        x: 0,
        y: 0,
        z: 0,
      },
    },
    seismicForce: 0,
    displacements: {
      x: 0,
      y: 0,
      z: 0,
    },
    isRestrictedX: false,
    isRestrictedY: false,
    isRestrictedZ: false,
    springX: 0,
    springY: 0,
    springZ: 0,
    userDOFX: 7,
    userDOFY: 8,
    userDOFZ: 9,
    id: uuidv4(),
  },
  {
    name: "v3",
    coordinateX: 5,
    coordinateY: 3.5,
    forces: {
      dead: {
        x: 5,
        y: 0,
        z: 0,
      },
      live: {
        x: 0,
        y: 0,
        z: 0,
      },
    },
    seismicForce: 0,
    displacements: {
      x: 0,
      y: 0,
      z: 0,
    },
    isRestrictedX: false,
    isRestrictedY: false,
    isRestrictedZ: false,
    springX: 0,
    springY: 0,
    springZ: 0,
    userDOFX: 13,
    userDOFY: 14,
    userDOFZ: 15,
    id: uuidv4(),
  },
  {
    name: "v4",
    coordinateX: 5,
    coordinateY: 0,
    forces: {
      dead: {
        x: 5,
        y: 0,
        z: 0,
      },
      live: {
        x: 0,
        y: 0,
        z: 0,
      },
    },
    seismicForce: 0,
    displacements: {
      x: 0,
      y: 0,
      z: 0,
    },
    isRestrictedX: true,
    isRestrictedY: true,
    isRestrictedZ: true,
    springX: 0,
    springY: 0,
    springZ: 0,
    userDOFX: 4,
    userDOFY: 5,
    userDOFZ: 6,
    id: uuidv4(),
  },
];

let baseColumna = 0.3;
let alturaColumna = 0.3;
let areaColumna = baseColumna * alturaColumna;
let inerciaColumna = (baseColumna * Math.pow(alturaColumna, 3)) / 12;
let elasticidadColumna = 15000 * Math.sqrt(210) * 10; // / 100 ** 2

let baseViga = 0.3;
let alturaViga = 0.5;
let areaViga = baseViga * alturaViga;
let inerciaViga = (baseViga * Math.pow(alturaViga, 3)) / 12;

let elasticidadViga = 15000 * Math.sqrt(210) * 10; // / 100 ** 2
// inerciaColumna = 213333.33;
// areaColumna = 1600;
// areaViga = 1600;
// inerciaViga = 213333.33;

export const initialEdgesData: IInputReactEdges[] = [
  {
    name: "e1",
    from: "v1",
    to: "v2",
    area: areaColumna,
    elasticity: elasticidadColumna,
    inertia: inerciaColumna,
    femIX: 0,
    femIY: 0,
    femIZ: 0,
    femJX: 0,
    femJY: 0,
    femJZ: 0,
    id: uuidv4(),
  },
  {
    name: "e2",
    from: "v2",
    to: "v3",
    area: areaViga,
    elasticity: elasticidadViga,
    inertia: inerciaViga,
    femIX: 0,
    femIY: 0,
    femIZ: 0,
    femJX: 0,
    femJY: 0,
    femJZ: 0,
    id: uuidv4(),
  },
  {
    name: "e3",
    from: "v3",
    to: "v4",
    area: areaColumna,
    elasticity: elasticidadColumna,
    inertia: inerciaColumna,
    femIX: 0,
    femIY: 0,
    femIZ: 0,
    femJX: 0,
    femJY: 0,
    femJZ: 0,
    id: uuidv4(),
  },
];
