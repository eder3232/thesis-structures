import { IAxisCoordinates, IAxisDOF } from "../interfaces/axis";
import {
  IVertex,
  IVerticesGetData,
  IVerticesSettings,
  IVerticesUtils,
} from "./vertices";

interface IInputBase {
  id: string;
  area: number;
  elasticity: number;
  inertia: number;
  from: string;
  to: string;
  fixedEndMoments: {
    i: IAxisDOF<number>;
    j: IAxisDOF<number>;
  };
}
export interface IInputEdge extends IInputBase {}

interface IDOF {
  string: {
    internal: string;
    user: string;
  };
  table: {
    internal: number;
    user: number;
  }[];
}

export interface IEdge extends IInputBase {
  lengthEdge: number;
  ea_l: number;
  sin: number;
  cos: number;
  DOF: IDOF;
  coordinates: {
    i: IAxisCoordinates<number>;
    j: IAxisCoordinates<number>;
  };
}

export class Edges {
  data = new Map<string, IEdge>();
  vertices: Map<string, IVertex>;
  utils: IVerticesUtils;
  settings: IVerticesSettings;
  constructor(vertices: IVerticesGetData) {
    this.vertices = vertices.data;
    this.utils = vertices.utils;
    this.settings = vertices.settings;
  }

  add({
    id,
    from,
    to,
    area,
    elasticity,
    inertia,
    fixedEndMoments,
  }: IInputEdge) {
    // Validaciones
    // Verificar que el edge con ese id no existe
    if (this.data.has(id)) {
      throw new Error(
        `La barra ${id} ya existe. Estos deben tener un nombre único.`,
      );
    }
    // Verificar que el from y el to existen:
    if (this.vertices.has(from) === false) {
      throw new Error(
        `El vértice ${from}, asignado a la barra ${id} no existe.`,
      );
    }
    if (this.vertices.has(to) === false) {
      throw new Error(`El vértice ${to}, asignado a la barra ${id} no existe.`);
    }

    //Valores necesarios
    const fromX = this.vertices.get(from)!.coordinates["x"];
    const fromY = this.vertices.get(from)!.coordinates["y"];

    const toX = this.vertices.get(to)!.coordinates["x"];
    const toY = this.vertices.get(to)!.coordinates["y"];

    const lengthEdge = Math.sqrt(
      Math.pow(toX - fromX, 2) + Math.pow(toY - fromY, 2),
    );

    const cos = (toX - fromX) / lengthEdge;
    const sin = (toY - fromY) / lengthEdge;
    const ea_l = (elasticity * area) / lengthEdge;

    const DOF: IDOF = {
      string: {
        internal: "",
        user: "",
      },
      table: [],
    };

    this.utils.axisDOF.map((a) =>
      DOF.table.push({
        internal: this.vertices.get(from)!.DOF[a].internal,
        user: this.vertices.get(from)!.DOF[a].user,
      }),
    );
    this.utils.axisDOF.map((a) =>
      DOF.table.push({
        internal: this.vertices.get(to)!.DOF[a].internal,
        user: this.vertices.get(to)!.DOF[a].user,
      }),
    );

    DOF.table.map((dof, i) => {
      //primero llenamos los del user
      i !== 0 ? (DOF.string.user += "-") : (DOF.string.user += "");
      DOF.string.user += String(dof.user);
      //luego llenamos los internal
      i !== 0 ? (DOF.string.internal += "-") : (DOF.string.internal += "");
      DOF.string.internal += String(dof.internal);
    });

    this.data.set(id, {
      id,
      area,
      elasticity,
      inertia,
      from,
      to,
      lengthEdge,
      ea_l,
      sin,
      cos,
      DOF,
      fixedEndMoments,
      coordinates: {
        i: { x: fromX, y: fromY },
        j: { x: toX, y: toY },
      },
    });
  }

  getData() {
    return {
      edges: this.data,
      vertices: this.vertices,
      utils: this.utils,
      settings: this.settings,
    };
  }
}

export type IEdgesGetData = ReturnType<typeof Edges.prototype.getData>;
