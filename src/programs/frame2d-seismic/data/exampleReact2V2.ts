import { v4 as uuidv4 } from "uuid";
import { IInputReactVertices } from "../interfaces/vertices";
import { IInputReactEdges } from "../interfaces/edges";
import { zeroFEM } from "../interfaces/fem";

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
    isRestricted: {
      x: true,
      y: true,
      z: true,
    },
    springs: {
      x: 0,
      y: 0,
      z: 0,
    },
    userDOF: {
      x: 1,
      y: 2,
      z: 3,
    },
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
    isRestricted: {
      x: false,
      y: false,
      z: false,
    },
    springs: {
      x: 0,
      y: 0,
      z: 0,
    },
    userDOF: {
      x: 7,
      y: 8,
      z: 9,
    },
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
    isRestricted: {
      x: false,
      y: false,
      z: false,
    },
    springs: {
      x: 0,
      y: 0,
      z: 0,
    },
    userDOF: {
      x: 13,
      y: 14,
      z: 15,
    },
    id: uuidv4(),
  },
  {
    name: "v4",
    coordinateX: 5,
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
    isRestricted: {
      x: true,
      y: true,
      z: true,
    },
    springs: {
      x: 0,
      y: 0,
      z: 0,
    },
    userDOF: {
      x: 4,
      y: 5,
      z: 6,
    },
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
    id: uuidv4(),
    fem: {
      dead: {
        point: [],
        distributedUniformly: [],
        distributedIntermediate: [],
        moment: [],
        custom: [],
      },
      live: {
        point: [],
        distributedUniformly: [],
        distributedIntermediate: [],
        moment: [],
        custom: [],
      },
    },
  },
  {
    name: "e2",
    from: "v2",
    to: "v3",
    area: areaViga,
    elasticity: elasticidadViga,
    inertia: inerciaViga,
    id: uuidv4(),
    fem: {
      dead: {
        point: [],
        distributedUniformly: [],
        distributedIntermediate: [],
        moment: [],
        custom: [],
      },
      live: {
        point: [],
        distributedUniformly: [],
        distributedIntermediate: [],
        moment: [],
        custom: [],
      },
    },
  },
  {
    name: "e3",
    from: "v3",
    to: "v4",
    area: areaColumna,
    elasticity: elasticidadColumna,
    inertia: inerciaColumna,
    id: uuidv4(),
    fem: {
      dead: {
        point: [],
        distributedUniformly: [],
        distributedIntermediate: [],
        moment: [],
        custom: [],
      },
      live: {
        point: [],
        distributedUniformly: [],
        distributedIntermediate: [],
        moment: [],
        custom: [],
      },
    },
  },
];
