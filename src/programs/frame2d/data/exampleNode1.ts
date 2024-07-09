import { Frame2D } from '../logic/frame2D'
import { Edges } from '../logic/edges'
import { Vertices } from '../logic/vertices'

const vertices1 = new Vertices({
  userHasDefinedDOF: true,
})

vertices1.add({
  id: 'v1',
  coordinates: { x: 0, y: 0 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: true, y: true, z: true },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 7, y: 6, z: 8 },
})

vertices1.add({
  id: 'v2',
  coordinates: { x: 5, y: 0 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: true, y: true, z: true },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 5, y: 4, z: 6 },
})

vertices1.add({
  id: 'v3',
  coordinates: { x: 0, y: 4 },
  forces: { x: 700, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: false, y: true, z: false },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 3, y: 2, z: 4 },
})

vertices1.add({
  id: 'v4',
  coordinates: { x: 5, y: 4 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: false, y: true, z: false },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 1, y: 0, z: 2 },
})

vertices1.add({
  id: 'v5',
  coordinates: { x: 0, y: 7 },
  forces: { x: 1000, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: false, y: false, z: false },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 0, y: 0, z: 0 },
})

vertices1.add({
  id: 'v6',
  coordinates: { x: 5, y: 7 },
  forces: { x: 0, y: 0, z: 0 },
  displacements: { x: 0, y: 0, z: 0 },
  isRestrained: { x: false, y: false, z: false },
  springs: { x: 0, y: 0, z: 0 },
  userDOF: { x: 0, y: 0, z: 0 },
})

const edges1 = new Edges(vertices1.getData())

const baseColumna = 0.25
const alturaColumna = 0.25
const areaColumna = baseColumna * alturaColumna
const inerciaColumna = (baseColumna * Math.pow(alturaColumna, 3)) / 12
const elasticidadColumna = 217370.6512 // / 100 ** 2

const baseViga = 0.25
const alturaViga = 0.5
const areaViga = baseViga * alturaViga
const inerciaViga = (baseViga * Math.pow(alturaViga, 3)) / 12

const elasticidadViga = 217370.6512 // / 100 ** 2

edges1.add({
  id: 'e1',
  from: 'v1',
  to: 'v3',
  area: areaColumna,
  elasticity: elasticidadColumna,
  inertia: inerciaColumna,
  fixedEndMoments: {
    ix: 0,
    iy: 0,
    iz: 0,
    jx: 0,
    jy: 0,
    jz: 0,
  },
})

edges1.add({
  id: 'e2',
  from: 'v2',
  to: 'v4',
  area: areaColumna,
  elasticity: elasticidadColumna,
  inertia: inerciaColumna,
  fixedEndMoments: {
    ix: 0,
    iy: 0,
    iz: 0,
    jx: 0,
    jy: 0,
    jz: 0,
  },
})

edges1.add({
  id: 'e3',
  from: 'v3',
  to: 'v5',
  area: areaColumna,
  elasticity: elasticidadColumna,
  inertia: inerciaColumna,
  fixedEndMoments: {
    ix: 0,
    iy: 0,
    iz: 0,
    jx: 0,
    jy: 0,
    jz: 0,
  },
})

edges1.add({
  id: 'e4',
  from: 'v4',
  to: 'v6',
  area: areaColumna,
  elasticity: elasticidadColumna,
  inertia: inerciaColumna,
  fixedEndMoments: {
    ix: 0,
    iy: 0,
    iz: 0,
    jx: 0,
    jy: 0,
    jz: 0,
  },
})

edges1.add({
  id: 'e5',
  from: 'v3',
  to: 'v4',
  area: areaViga,
  elasticity: elasticidadViga,
  inertia: inerciaViga,
  fixedEndMoments: {
    ix: 0,
    iy: 0,
    iz: 0,
    jx: 0,
    jy: 0,
    jz: 0,
  },
})

edges1.add({
  id: 'e6',
  from: 'v5',
  to: 'v6',
  area: areaViga,
  elasticity: elasticidadViga,
  inertia: inerciaViga,
  fixedEndMoments: {
    ix: 0,
    iy: 0,
    iz: 0,
    jx: 0,
    jy: 0,
    jz: 0,
  },
})

export const frame1 = new Frame2D(edges1.getData())

// frame1.generateLocals()
