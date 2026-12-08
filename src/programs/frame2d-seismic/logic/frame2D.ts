import { IEdge, IEdgesGetData } from "./edges";
import { IVertex, IVerticesUtils } from "./vertices";
import { twoDimensionalArray } from "../utils/twoDimensionalArray";
import { localEndForcesToGlobal } from "../../../shared/structural/fem/fixedEndForces";

import { add, inv, multiply, subtract, transpose, zeros } from "mathjs";

export interface IOrderDOF {
  name: string;
  isRestricted: boolean;
  dof_user: number;
  dof_internal: number;
}

interface IDataArray {
  force: string | number;
  displacement: string | number;
  name: string;
  dofInternal: number;
  dofUser: number;
  isRestricted: boolean;
  k: number;
}

export interface ILocalArrays {
  transform: number[][];
  transformTransposed: number[][];
  // withoutEa_localCoordinates: number[][]
  // local_localCoordinates: number[][]
  // withoutEa_globalCoordinates: number[][]
  // local_globalCoordinates: number[][]
  local: number[][];
  global: number[][];
  tableDOFInternal: number[];
  tableDOFUser: number[];
}

interface ISolvedEdges {
  u: number[][];
}

export class Frame2D {
  verticesUtils: IVerticesUtils;
  vertices: Map<string, IVertex>;
  edges: Map<string, IEdge>;

  settings: {
    dofRestricted: number;
    dofUnrestricted: number;
    dofTotal: number;
    dofForVertex: number;
    lengthTableDOF: number;
    isRestrictedAbove: boolean;
  };

  utils: {
    orderOfDOF: IOrderDOF[];
    dofPointerInDataArray: Map<number, number>;
  } = {
    orderOfDOF: [],
    dofPointerInDataArray: new Map(),
  };

  dataArray: Map<number, IDataArray> = new Map();

  localArrays: Map<string, ILocalArrays> = new Map();

  f: {
    global: (number | string)[][];
    restricted: string[][];
    unrestricted: number[][];
  };

  FEM: {
    global: number[][];
    restricted: number[][];
    unrestricted: number[][];
  };

  k: {
    global: number[][];
    krr: number[][];
    kru: number[][];
    kur: number[][];
    kuu: number[][];
  };

  u: {
    global: (number | string)[][];
    restricted: number[][];
    unrestricted: string[][];
  };

  solved: {
    u: {
      unrestricted: number[][];
      global: number[][];
    };
    f: {
      restricted: number[][];
      global: number[][];
    };
    edges: {
      [key: string]: ISolvedEdges;
    };
  } = {
    f: {
      restricted: [],
      global: [],
    },
    u: {
      unrestricted: [],
      global: [],
    },
    edges: {},
  };

  constructor(edgesData: IEdgesGetData) {
    this.vertices = edgesData.vertices;
    this.verticesUtils = edgesData.utils;
    this.edges = edgesData.edges;

    const dofForVertex = this.verticesUtils.axisDOF.length;

    const u = this.verticesUtils.unrestrictedDOF;
    const r = this.verticesUtils.restrictedDOF;
    const t = this.verticesUtils.totalDOF;

    this.settings = {
      dofRestricted: r,
      dofUnrestricted: u,
      dofTotal: t,
      dofForVertex: dofForVertex,
      lengthTableDOF: edgesData.utils.axisDOF.length * dofForVertex,
      isRestrictedAbove: true,
    };

    this.f = {
      global: zeros(t, 1).valueOf() as (number | string)[][],
      restricted: twoDimensionalArray(r, 1, ""),
      unrestricted: twoDimensionalArray(u, 1, 0),
    };

    this.FEM = {
      global: zeros(t, 1).valueOf() as number[][],
      restricted: twoDimensionalArray(r, 1, 0),
      unrestricted: twoDimensionalArray(u, 1, 0),
    };

    this.k = {
      global: zeros(t, t).valueOf() as number[][],
      krr: zeros(r, r).valueOf() as number[][],
      kru: zeros(r, u).valueOf() as number[][],
      kur: zeros(u, r).valueOf() as number[][],
      kuu: zeros(u, u).valueOf() as number[][],
    };

    this.u = {
      global: zeros(t, 1).valueOf() as (number | string)[][],
      restricted: twoDimensionalArray(r, 1, 0),
      unrestricted: twoDimensionalArray(u, 1, ""),
    };
  }

  generateLocals() {
    for (const [key, value] of this.edges) {
      const local = zeros(6, 6).valueOf() as number[][];

      const elasticity = value.elasticity;
      const inertia = value.inertia;
      const length = value.lengthEdge;
      const area = value.area;

      const ea_l = (elasticity * area) / length;

      const ei12_l3 = (12 * elasticity * inertia) / length ** 3;

      const ei6_l2 = (6 * elasticity * inertia) / length ** 2;

      const ei4_l = (4 * elasticity * inertia) / length;

      const ei2_l = (2 * elasticity * inertia) / length;

      local[0][0] = ea_l;
      local[1][1] = ei12_l3;
      local[1][2] = ei6_l2;
      local[2][1] = ei6_l2;
      local[2][2] = ei4_l;

      local[0][3] = -ea_l;
      local[1][4] = -ei12_l3;
      local[1][5] = ei6_l2;
      local[2][4] = -ei6_l2;
      local[2][5] = ei2_l;

      local[3][0] = -ea_l;
      local[4][1] = -ei12_l3;
      local[4][2] = -ei6_l2;
      local[5][1] = ei6_l2;
      local[5][2] = ei2_l;

      local[3][3] = ea_l;
      local[4][4] = ei12_l3;
      local[4][5] = -ei6_l2;
      local[5][4] = -ei6_l2;
      local[5][5] = ei4_l;

      const c = value.cos;
      const s = value.sin;

      const transform = [
        [c, s, 0, 0, 0, 0],
        [-s, c, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0],
        [0, 0, 0, c, s, 0],
        [0, 0, 0, -s, c, 0],
        [0, 0, 0, 0, 0, 1],
      ];

      const transformTransposed = transpose(transform).valueOf() as number[][];

      const global = multiply(multiply(transformTransposed, local), transform);

      const tableDOFInternal = value.DOF.table.map((dof) => dof.internal);
      const tableDOFUser = value.DOF.table.map((dof) => dof.user);

      this.localArrays.set(key, {
        transform,
        transformTransposed,
        local,
        global,
        tableDOFInternal,
        tableDOFUser,
      });
    }
    return this.localArrays;
  }

  generateDataArray() {
    for (const [key, value] of this.vertices) {
      this.verticesUtils.axisDOF.map((a) => {
        const data: IDataArray = {
          name: `Node-${key}-${a}`,
          dofInternal: value.DOF[a]["internal"],
          dofUser: value.DOF[a]["user"],
          isRestricted: value.isRestrained[a],
          k: value.springs[a],
          force: 0, //Assign value
          displacement: 0, //Assign value
        };

        if (value.isRestrained[a]) {
          data.force = `F-${key}-${a}`;
          data.displacement = value.displacements[a];
        } else {
          data.force = value.forces[a];
          data.displacement = `U-${key}-${a}`;
        }

        this.dataArray.set(value.DOF[a]["internal"], data);
      });
    }
    return this.dataArray;
  }

  generateOrderOfDOF({ isRestrictedAbove }: { isRestrictedAbove: boolean }) {
    this.settings.isRestrictedAbove = isRestrictedAbove;

    const dofDataRestricted: {
      dof_user: number;
      dof_internal: number;
      isRestricted: boolean;
      name: string;
    }[] = [];
    const dofDataUnrestricted: {
      dof_user: number;
      dof_internal: number;
      isRestricted: boolean;
      name: string;
    }[] = [];

    for (const [key, value] of this.dataArray) {
      if (value.isRestricted) {
        dofDataRestricted.push({
          dof_user: value.dofUser,
          dof_internal: value.dofInternal,
          isRestricted: value.isRestricted,
          name: value.name,
        });
      } else {
        dofDataUnrestricted.push({
          dof_user: value.dofUser,
          dof_internal: value.dofInternal,
          isRestricted: value.isRestricted,
          name: value.name,
        });
      }
    }

    // reordenando para tratar de darle la forma que quiere el usuario

    dofDataRestricted.sort((a, b) => a.dof_user - b.dof_user);
    dofDataUnrestricted.sort((a, b) => a.dof_user - b.dof_user);

    if (isRestrictedAbove) {
      this.utils.orderOfDOF = [...dofDataRestricted, ...dofDataUnrestricted];
    } else {
      this.utils.orderOfDOF = [...dofDataUnrestricted, ...dofDataRestricted];
    }
    return this.utils.orderOfDOF;
  }

  generateDOFPointerInDataArray() {
    this.utils.orderOfDOF.map((dof, index) => {
      this.utils.dofPointerInDataArray.set(dof.dof_internal, index);
    });
    return this.utils.dofPointerInDataArray;
  }

  assembler(e: ILocalArrays, global: number[][]) {
    const copyGlobal = structuredClone(global);
    const lengthTableDOF = this.verticesUtils.axisDOF.length * 2;
    for (let i = 0; i < lengthTableDOF; i++) {
      const row = this.utils.dofPointerInDataArray.get(e.tableDOFInternal[i]);
      for (let j = 0; j < lengthTableDOF; j++) {
        const column = this.utils.dofPointerInDataArray.get(
          e.tableDOFInternal[j],
        );
        copyGlobal[row!][column!] += e.global[i][j];
      }
    }

    // console.log(
    //   `Matriz de rigidez local provisional al ensamblar: ${e.tableDOF}`
    // )
    // tablePrinter(copyGlobal, 2)
    return copyGlobal;
  }

  buildGlobal() {
    let currentGlobal = structuredClone(this.k.global);
    const record = [{ label: "0", value: currentGlobal }];
    for (const [key, value] of this.localArrays) {
      currentGlobal = this.assembler(value, currentGlobal);
      record.push({ label: `${key}`, value: structuredClone(currentGlobal) });
    }
    this.k.global = currentGlobal;
    // console.log('Matriz de rigidez global:')
    // tablePrinter(this.k.global, 2)
    return {
      kGlobal: this.k.global,
      record,
    };
  }

  buildForces() {
    if (this.settings.isRestrictedAbove) {
      for (const [key, value] of this.dataArray) {
        if (value["isRestricted"]) {
          this.f.restricted[
            this.utils.dofPointerInDataArray.get(value.dofInternal)!
          ][0] = value.force.toString(); //`F-${key}`
          this.f.global[
            this.utils.dofPointerInDataArray.get(value.dofInternal)!
          ][0] = value.force.toString(); //`F-${key}`
        } else {
          this.f.unrestricted[
            this.utils.dofPointerInDataArray.get(value.dofInternal)! -
              this.verticesUtils.restrictedDOF
          ][0] = value.force as number;
          this.f.global[
            this.utils.dofPointerInDataArray.get(value.dofInternal)!
          ][0] = value.force as number;
        }
      }
    } else {
      for (const [key, value] of this.dataArray) {
        if (value["isRestricted"]) {
          this.f.restricted[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])! -
              this.verticesUtils.unrestrictedDOF
          ][0] = value.force.toString(); //`F-${key}`
          this.f.global[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.force.toString(); //`F-${key}`
        } else {
          this.f.unrestricted[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.force as number;
          this.f.global[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.force as number;
        }
      }
    }

    // console.log("Vector de fuerzas global:");
    // console.table(this.f.global);
    // console.log('Vector de fuerzas restringidas:')
    // console.table(this.f.restricted)
    // console.log('Vector de fuerzas irrestringidas:')
    // console.table(this.f.unrestricted)

    return {
      restricted: this.f.restricted,
      unrestricted: this.f.unrestricted,
      global: this.f.global,
    };
  }

  buildForcesFixedEndMoments() {
    Array.from(this.edges.values()).map((edge) => {
      // Los FEM se ingresan en ejes locales de la barra: se pasan a globales con Tᵀ
      // antes de ensamblarlos (en barras horizontales Tᵀ es la identidad).
      const femGlobal = localEndForcesToGlobal(
        edge.fixedEndMoments,
        edge.cos,
        edge.sin,
      );
      this.FEM.global[
        this.utils.dofPointerInDataArray.get(edge.DOF.table[0].internal)!
      ][0] += femGlobal.i.x;
      this.FEM.global[
        this.utils.dofPointerInDataArray.get(edge.DOF.table[1].internal)!
      ][0] += femGlobal.i.y;
      this.FEM.global[
        this.utils.dofPointerInDataArray.get(edge.DOF.table[2].internal)!
      ][0] += femGlobal.i.z;
      this.FEM.global[
        this.utils.dofPointerInDataArray.get(edge.DOF.table[3].internal)!
      ][0] += femGlobal.j.x;
      this.FEM.global[
        this.utils.dofPointerInDataArray.get(edge.DOF.table[4].internal)!
      ][0] += femGlobal.j.y;
      this.FEM.global[
        this.utils.dofPointerInDataArray.get(edge.DOF.table[5].internal)!
      ][0] += femGlobal.j.z;
    });

    const u = this.verticesUtils.unrestrictedDOF;
    const r = this.verticesUtils.restrictedDOF;

    //TODO REVISAR:
    if (this.settings.isRestrictedAbove) {
      for (let i = 0; i < r; i++) {
        this.FEM.restricted[i][0] = this.FEM.global[i][0];
      }
      for (let i = 0; i < u; i++) {
        this.FEM.unrestricted[i][0] = this.FEM.global[i + r][0];
      }
    } else {
      for (let i = 0; i < r; i++) {
        this.FEM.restricted[i][0] = this.FEM.global[i + u][0];
      }
      for (let i = 0; i < u; i++) {
        this.FEM.unrestricted[i][0] = this.FEM.global[i][0];
      }
    }

    return {
      restricted: this.FEM.restricted,
      unrestricted: this.FEM.unrestricted,
      global: this.FEM.global,
    };
  }

  buildDisplacements() {
    if (this.settings.isRestrictedAbove) {
      for (const [key, value] of this.dataArray) {
        if (value["isRestricted"]) {
          this.u.restricted[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.displacement as number;

          this.u.global[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.displacement;
        } else {
          this.u.unrestricted[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])! -
              this.settings.dofRestricted
          ][0] = value.displacement.toString(); //`U-${key}`

          this.u.global[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.displacement.toString(); //`U-${key}`
        }
      }
    } else {
      for (const [key, value] of this.dataArray) {
        if (value["isRestricted"]) {
          this.u.restricted[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])! -
              this.settings.dofUnrestricted
          ][0] = value.displacement as number;

          this.u.global[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.displacement;
        } else {
          this.u.unrestricted[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.displacement.toString(); //`U-${key}`

          this.u.global[
            this.utils.dofPointerInDataArray.get(value["dofInternal"])!
          ][0] = value.displacement.toString(); //`U-${key}`
        }
      }
    }
    // console.log('Vector de desplazamientos global:')
    // console.table(this.u.global)
    // console.log('Vector de desplazamientos restringidos:')
    // console.table(this.u.restricted)
    // console.log('Vector de desplazamientos irrestringidos:')
    // console.table(this.u.unrestricted)

    return {
      restricted: this.u.restricted,
      unrestricted: this.u.unrestricted,
      global: this.u.global,
    };
  }

  splitGlobal() {
    const u = this.verticesUtils.unrestrictedDOF;
    const r = this.verticesUtils.restrictedDOF;
    if (this.settings.isRestrictedAbove) {
      // |krr kru|
      // |kur kuu|
      // krr
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < r; j++) {
          this.k.krr[i][j] = this.k.global[i][j];
        }
      }
      //kru
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < u; j++) {
          this.k.kru[i][j] = this.k.global[i][j + r];
        }
      }
      //kur
      for (let i = 0; i < u; i++) {
        for (let j = 0; j < r; j++) {
          this.k.kur[i][j] = this.k.global[i + r][j];
        }
      }
      //kuu
      for (let i = 0; i < u; i++) {
        for (let j = 0; j < u; j++) {
          this.k.kuu[i][j] = this.k.global[i + r][j + r];
        }
      }
    } else {
      // |kuu kur|
      // |kru krr|
      //krr
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < r; j++) {
          this.k.krr[i][j] = this.k.global[i + u][j + u];
        }
      }
      //kru
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < u; j++) {
          this.k.kru[i][j] = this.k.global[i + u][j];
        }
      }
      //kur
      for (let i = 0; i < u; i++) {
        for (let j = 0; j < r; j++) {
          this.k.kur[i][j] = this.k.global[i][j + u];
        }
      }
      //kuu
      for (let i = 0; i < u; i++) {
        for (let j = 0; j < u; j++) {
          this.k.kuu[i][j] = this.k.global[i][j];
        }
      }
    }
    // console.log('krr')
    // tablePrinter(this.k.krr, 2)
    // console.log('kur')
    // tablePrinter(this.k.kur, 2)
    // console.log('kru')
    // tablePrinter(this.k.kru, 2)
    // console.log('kuu')
    // tablePrinter(this.k.kuu, 2)

    return {
      kuu: this.k.kuu,
      kru: this.k.kru,
      kur: this.k.kur,
      krr: this.k.krr,
    };
  }

  solveDisplacements() {
    // todos los GDL restringidos (p. ej. viga biempotrada cargada en el tramo)
    if (this.k.kuu.length === 0) {
      this.solved.u.unrestricted = [];
      return { uuSolved: this.solved.u.unrestricted, ok: true, message: "" };
    }
    try {
      inv(this.k.kuu);
    } catch {
      return {
        ok: false,
        message: "La matriz kuu no tiene inversa, verifica los datos.",
        uuSolved: [],
      };
    }

    this.solved.u.unrestricted = multiply(
      inv(this.k.kuu),
      subtract(
        subtract(this.f.unrestricted, this.FEM.unrestricted),

        multiply(this.k.kur, this.u.restricted),
      ),
    );

    // console.log('uSolved')
    // tablePrinter(this.solved.u.unrestricted, 4)
    return { uuSolved: this.solved.u.unrestricted, ok: true, message: "" };
  }

  solveForces() {
    if (this.solved.u.unrestricted.length === 0) {
      this.solved.f.restricted = add(
        multiply(this.k.krr, this.u.restricted),
        this.FEM.restricted,
      );
      return this.solved.f.restricted;
    }
    this.solved.f.restricted = add(
      add(
        multiply(this.k.krr, this.u.restricted),
        multiply(this.k.kru, this.solved.u.unrestricted),
      ),
      this.FEM.restricted,
    );
    // console.log('fSolved')
    // tablePrinter(this.solved.f.restricted, 6)
    return this.solved.f.restricted;
  }

  //TODO: Falta fixear la resta con momentos de empotramiento perfecto.
  joinGlobalForces() {
    if (this.settings.isRestrictedAbove) {
      this.solved.f.global = [
        ...this.solved.f.restricted,
        ...this.f.unrestricted,
      ];
    } else {
      this.solved.f.global = [
        ...this.f.unrestricted,
        ...this.solved.f.restricted,
      ];
    }

    return this.solved.f.global;
  }

  joinGlobalDisplacements() {
    if (this.settings.isRestrictedAbove) {
      this.solved.u.global = [
        ...this.u.restricted,
        ...this.solved.u.unrestricted,
      ];
    } else {
      this.solved.u.global = [
        ...this.solved.u.unrestricted,
        ...this.u.restricted,
      ];
    }

    return this.solved.u.global;
  }

  addDisplacementForEachEdge() {
    for (const [key, value] of this.edges) {
      const obj: ISolvedEdges = {
        u: [],
      };

      for (const DOF of value.DOF.table) {
        obj.u.push(
          this.solved.u.global[
            this.utils.dofPointerInDataArray.get(DOF.internal) as number
          ],
        );
      }

      this.solved.edges[key] = obj;
    }

    return this.solved.edges;
  }

  calculateInternalForces() {
    const internalForces: Map<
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
    > = new Map();
    for (const [key, value] of this.edges) {
      // console.log(this.localArrays.get(key)!.local_globalCoordinates)

      // console.log(this.localArrays.get(key)!.transformTransposed)

      // console.log('multiplicacion!')
      // console.log(
      //   multiply(
      //     this.localArrays.get(key)!.transformTransposed, // 2x4
      //     this.localArrays.get(key)!.local_globalCoordinates // 4x4
      //   ) // 2x4
      // )

      // console.log(this.solved.edges[key].u)
      // console.log('final')
      // console.log(
      //   multiply(
      //     this.solved.edges[key].u, //1x4
      //     multiply(
      //       this.localArrays.get(key)!.transformTransposed, // 2x4
      //       this.localArrays.get(key)!.local_globalCoordinates // 4x4
      //     ) // 2x4
      //   )
      // )

      const FEM = [
        [value.fixedEndMoments.i.x],
        [value.fixedEndMoments.i.y],
        [value.fixedEndMoments.i.z],
        [value.fixedEndMoments.j.x],
        [value.fixedEndMoments.j.y],
        [value.fixedEndMoments.j.z],
      ];

      const internalForcesMatrix = add(
        multiply(
          this.localArrays.get(key)!.local,
          multiply(
            this.localArrays.get(key)!.transform,
            this.solved.edges[key].u,
          ),
        ),
        FEM,
      );

      // const internalForce = add(
      //   multiply(
      //     [[0, -value.cos, -value.sin, 0, value.cos, value.sin]],
      //     this.solved.edges[key].u.map((x) => [x]),
      //   ),
      //   [
      //     [
      //       value.fixedEndMoments.i.x,
      //       value.fixedEndMoments.i.y,
      //       value.fixedEndMoments.i.z,
      //       value.fixedEndMoments.j.x,
      //       value.fixedEndMoments.j.y,
      //       value.fixedEndMoments.j.z,
      //     ],
      //   ],
      // );

      // const probando=multiply(this.localArrays.get(key)!.local_localCoordinates,)

      // console.log(fuerzasInternas)

      const res = {
        // internalForce:0,
        solution: {
          local: this.localArrays.get(key)!.local,
          transform: this.localArrays.get(key)!.transform,
          u: this.solved.edges[key].u,
          internalForces: internalForcesMatrix,
          FEM: FEM,
        },
      };

      internalForces.set(key, res);
    }
    return internalForces;
  }
}
