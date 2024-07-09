import { IEdge, IEdgesGetData } from './edges'
import { IVertex, IVerticesUtils } from './vertices'
import { twoDimensionalArray } from '../utils/twoDimensionalArray'

import { add, inv, multiply, subtract, transpose, zeros } from 'mathjs'

export interface IOrderDOF {
  name: string
  isRestricted: boolean
  dof_user: number
  dof_internal: number
}

interface IDataArray {
  force: string | number
  displacement: string | number
  name: string
  dofInternal: number
  dofUser: number
  isRestricted: boolean
  k: number
}

export interface ILocalArrays {
  transform: number[][]
  transformTransposed: number[][]
  // withoutEa_localCoordinates: number[][]
  // local_localCoordinates: number[][]
  // withoutEa_globalCoordinates: number[][]
  // local_globalCoordinates: number[][]
  local: number[][]
  global: number[][]
  tableDOFInternal: number[]
  tableDOFUser: number[]
}

export class Frame2D {
  verticesUtils: IVerticesUtils
  vertices: Map<string, IVertex>
  edges: Map<string, IEdge>

  settings: {
    dofRestricted: number
    dofUnrestricted: number
    dofTotal: number
    dofForVertex: number
    lengthTableDOF: number
    isRestrictedAbove: boolean
  }

  utils: {
    orderOfDOF: IOrderDOF[]
    dofPointerInDataArray: Map<number, number>
  } = {
    orderOfDOF: [],
    dofPointerInDataArray: new Map(),
  }

  dataArray: Map<number, IDataArray> = new Map()

  localArrays: Map<string, ILocalArrays> = new Map()

  f: {
    global: (number | string)[][]
    restricted: string[][]
    unrestricted: number[][]
  }

  k: {
    global: number[][]
    krr: number[][]
    kru: number[][]
    kur: number[][]
    kuu: number[][]
  }

  u: {
    global: (number | string)[][]
    restricted: number[][]
    unrestricted: string[][]
  }

  constructor(edgesData: IEdgesGetData) {
    this.vertices = edgesData.vertices
    this.verticesUtils = edgesData.utils
    this.edges = edgesData.edges

    const dofForVertex = this.verticesUtils.axisDOF.length

    const u = this.verticesUtils.unrestrictedDOF
    const r = this.verticesUtils.restrictedDOF
    const t = this.verticesUtils.totalDOF

    this.settings = {
      dofRestricted: r,
      dofUnrestricted: u,
      dofTotal: t,
      dofForVertex: dofForVertex,
      lengthTableDOF: edgesData.utils.axisDOF.length * dofForVertex,
      isRestrictedAbove: true,
    }

    this.f = {
      global: zeros(t, 1).valueOf() as (number | string)[][],
      restricted: twoDimensionalArray(r, 1, ''),
      unrestricted: twoDimensionalArray(u, 1, 0),
    }

    this.k = {
      global: zeros(t, t).valueOf() as number[][],
      krr: zeros(r, r).valueOf() as number[][],
      kru: zeros(r, u).valueOf() as number[][],
      kur: zeros(u, r).valueOf() as number[][],
      kuu: zeros(u, u).valueOf() as number[][],
    }

    this.u = {
      global: zeros(t, 1).valueOf() as (number | string)[][],
      restricted: twoDimensionalArray(r, 1, 0),
      unrestricted: twoDimensionalArray(u, 1, ''),
    }
  }

  generateLocals() {
    for (const [key, value] of this.edges) {
      const local = zeros(6, 6).valueOf() as number[][]

      const elasticity = value.elasticity
      const inertia = value.inertia
      const length = value.lengthEdge
      const area = value.area

      const ea_l = (elasticity * area) / length

      const ei12_l3 = (12 * elasticity * inertia) / length ** 3

      const ei6_l2 = (6 * elasticity * inertia) / length ** 2

      const ei4_l = (4 * elasticity * inertia) / length

      const ei2_l = (2 * elasticity * inertia) / length

      local[0][0] = ea_l
      local[1][1] = ei12_l3
      local[1][2] = ei6_l2
      local[2][1] = ei6_l2
      local[2][2] = ei4_l

      local[0][3] = -ea_l
      local[1][4] = -ei12_l3
      local[1][5] = ei6_l2
      local[2][4] = -ei6_l2
      local[2][5] = ei2_l

      local[3][0] = -ea_l
      local[4][1] = -ei12_l3
      local[4][2] = -ei6_l2
      local[5][1] = ei6_l2
      local[5][2] = ei2_l

      local[3][3] = ea_l
      local[4][4] = ei12_l3
      local[4][5] = -ei6_l2
      local[5][4] = -ei6_l2
      local[5][5] = ei4_l

      const c = value.cos
      const s = value.sin

      const transform = [
        [c, s, 0, 0, 0, 0],
        [-s, c, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0],
        [0, 0, 0, c, s, 0],
        [0, 0, 0, -s, c, 0],
        [0, 0, 0, 0, 0, 1],
      ]

      const transformTransposed = transpose(transform).valueOf() as number[][]

      const global = multiply(multiply(transformTransposed, local), transform)

      const tableDOFInternal = value.DOF.table.map((dof) => dof.internal)
      const tableDOFUser = value.DOF.table.map((dof) => dof.user)

      console.log(value.id)
      console.table(local)
      this.localArrays.set(key, {
        transform,
        transformTransposed,
        local,
        global,
        tableDOFInternal,
        tableDOFUser,
      })
    }
  }
}
