import { Frame2D } from "../logic/frame2D";
import { Edges } from "../logic/edges";
import { Vertices } from "../logic/vertices";

const vertices1 = new Vertices({
  userHasDefinedDOF: true,
});

vertices1.add({
  id: "v1",
  coordinates: { x: 0, y: 0 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: true, y: true, z: true },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 1, y: 2, z: 3 },
});

vertices1.add({
  id: "v2",
  coordinates: { x: 350, y: 0 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: true, y: true, z: true },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 7, y: 8, z: 9 },
});

vertices1.add({
  id: "v3",
  coordinates: { x: 700, y: 0 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: true, y: true, z: true },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 13, y: 14, z: 15 },
});

vertices1.add({
  id: "v4",
  coordinates: { x: 0, y: 280 },
  forces: { x: 100, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: false, y: false, z: false },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 4, y: 5, z: 6 },
});

vertices1.add({
  id: "v5",
  coordinates: { x: 350, y: 280 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: false, y: false, z: false },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 10, y: 11, z: 12 },
});

vertices1.add({
  id: "v6",
  coordinates: { x: 700, y: 280 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: false, y: false, z: false },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 16, y: 17, z: 18 },
});

export const edges1 = new Edges(vertices1.getData());

let baseColumna = 0.25;
let alturaColumna = 0.25;
let areaColumna = baseColumna * alturaColumna;
let inerciaColumna = (baseColumna * Math.pow(alturaColumna, 3)) / 12;
let elasticidadColumna = 217370.6512; // / 100 ** 2

let baseViga = 0.25;
let alturaViga = 0.5;
let areaViga = baseViga * alturaViga;
let inerciaViga = (baseViga * Math.pow(alturaViga, 3)) / 12;

let elasticidadViga = 217370.6512; // / 100 ** 2
inerciaColumna = 213333.33;
areaColumna = 1600;
areaViga = 1600;
inerciaViga = 213333.33;

edges1.add({
  id: "e1",
  from: "v1",
  to: "v4",
  area: areaColumna,
  elasticity: elasticidadColumna,
  inertia: inerciaColumna,
  fixedEndMoments: {
    i: {
      x: 0,
      y: 0,
      z: 0,
    },
    j: {
      x: 0,
      y: 0,
      z: 0,
    },
  },
});

edges1.add({
  id: "e2",
  from: "v2",
  to: "v5",
  area: areaColumna,
  elasticity: elasticidadColumna,
  inertia: inerciaColumna,
  fixedEndMoments: {
    i: {
      x: 0,
      y: 0,
      z: 0,
    },
    j: {
      x: 0,
      y: 0,
      z: 0,
    },
  },
});

edges1.add({
  id: "e3",
  from: "v3",
  to: "v6",
  area: areaColumna,
  elasticity: elasticidadColumna,
  inertia: inerciaColumna,
  fixedEndMoments: {
    i: {
      x: 0,
      y: 0,
      z: 0,
    },
    j: {
      x: 0,
      y: 0,
      z: 0,
    },
  },
});

edges1.add({
  id: "e4",
  from: "v4",
  to: "v5",
  area: areaColumna,
  elasticity: elasticidadColumna,
  inertia: inerciaColumna,
  fixedEndMoments: {
    i: {
      x: 0,
      y: 75,
      z: 6562.5,
    },
    j: {
      x: 0,
      y: 75,
      z: -6562.5,
    },
  },
});

edges1.add({
  id: "e5",
  from: "v5",
  to: "v6",
  area: areaViga,
  elasticity: elasticidadViga,
  inertia: inerciaViga,
  fixedEndMoments: {
    i: {
      x: 0,
      y: 14000,
      z: 816666.67,
    },
    j: {
      x: 0,
      y: 14000,
      z: -816666.67,
    },
  },
});

// frame1.generateLocals()
