import { IAxisCoordinates, IAxisDOF } from "../interfaces/axis";

export interface IBaseVertex {
  id: string;
  coordinates: IAxisCoordinates<number>;
  forces: IAxisDOF<number>;
  displacements: IAxisDOF<number>;
  springs: IAxisDOF<number>;
  isRestrained: IAxisDOF<boolean>;
}

export interface IVertex extends IBaseVertex {
  DOF: {
    x: { internal: number; user: number };
    y: { internal: number; user: number };
    z: { internal: number; user: number };
  };
}

export interface IInputVertex extends IBaseVertex {
  userDOF?: IAxisDOF<number>;
}

export interface IVerticesUtils {
  axisCoordinates: ReadonlyArray<"x" | "y">;
  axisDOF: ReadonlyArray<"x" | "y" | "z">;
  restrictedDOF: number;
  unrestrictedDOF: number;
  totalDOF: number;
}

export interface IVerticesSettings {
  userHasDefinedDOF: boolean;
}

export class Vertices {
  data = new Map<string, IVertex>();
  utils: IVerticesUtils = {
    axisCoordinates: ["x", "y"],
    axisDOF: ["x", "y", "z"],
    restrictedDOF: 0,
    unrestrictedDOF: 0,
    totalDOF: 0,
  };
  settings: IVerticesSettings = {
    userHasDefinedDOF: false,
  };

  constructor({ userHasDefinedDOF }: { userHasDefinedDOF: boolean }) {
    this.settings.userHasDefinedDOF = userHasDefinedDOF;
  }

  add({
    id,
    coordinates,
    forces,
    displacements,
    springs,
    isRestrained,
    userDOF,
  }: IInputVertex) {
    //Validaciones
    if (this.settings.userHasDefinedDOF && userDOF === undefined) {
      throw new Error(
        `Se debe proporcionar unos grados de libertad para el vertice: ${id}`,
      );
    }
    // Verificar si el vertice ya existe
    if (this.data.has(id)) {
      throw new Error(
        `El vertice con el ${id} ya existe. No pueden haber dos vertices con el mismo id.`,
      );
    }
    // Verificar si no existe otro vertice en la misma coordenada
    for (const [, vertex] of this.data) {
      if (
        vertex.coordinates.x === coordinates.x &&
        vertex.coordinates.y === coordinates.y
      ) {
        throw new Error(
          `Ya existe un vertice en las coordenadas ${coordinates.x}, ${coordinates.y}.`,
        );
      }
    }

    // Verificar que los grados de libertad restringidos no tengan una fuerza aplicada
    for (const a of this.utils.axisDOF) {
      if (isRestrained[a] === true && forces[a] !== 0) {
        throw new Error(
          `El vertice con el ${id} tiene un grado de libertad restringido con una fuerza aplicada. No puede haber una fuerza aplicada en un grado de libertad restringido.`,
        );
      }
      if (isRestrained[a] === false && displacements[a] !== 0) {
        throw new Error(
          `El vertice con el ${id} tiene un grado de libertad libre con un desplazamiento aplicado. No puede haber un desplazamiento aplicado en un grado de libertad libre.`,
        );
      }
    }
    // Verificar si un grado de libertad que posee un resorte, no este restringido.
    for (const a of this.utils.axisDOF) {
      if (springs[a] !== 0 && isRestrained[a] === true) {
        throw new Error(
          `El vertices ${id}en el eje ${a} tiene un resortes y está restringido, el grado de libertad no puede estar restringido, ya que de ser asi calculariamos la reacción, pero lo que queremos calcular en ese grado de libertad es el desplazamiento, con el que podras calcular la fuerza interna del resorte.`,
        );
      }
    }

    // Contando grados de libertad
    for (const axis of this.utils.axisDOF) {
      if (isRestrained[axis]) {
        this.utils.restrictedDOF += 1;
      } else {
        this.utils.unrestrictedDOF += 1;
      }
      this.utils.totalDOF += 1;
    }

    const DOF = {
      x: { internal: 0, user: 0 },
      y: { internal: 0, user: 0 },
      z: { internal: 0, user: 0 },
    };

    const enumerator = this.data.size * this.utils.axisDOF.length;

    for (const [index, element] of this.utils.axisDOF.entries()) {
      DOF[element].internal = enumerator + index;
    }

    if (this.settings.userHasDefinedDOF && userDOF) {
      for (const axis of this.utils.axisDOF) {
        DOF[axis].user = userDOF[axis];
      }
    } else {
      for (const axis of this.utils.axisDOF) {
        DOF[axis].user = DOF[axis].internal + 1;
      }
    }

    this.data.set(id, {
      id,
      forces,
      displacements,
      isRestrained,
      coordinates,
      DOF,
      springs,
    });
  }

  getData() {
    return {
      data: this.data,
      utils: this.utils,
      settings: this.settings,
    };
  }
}

export type IVerticesGetData = ReturnType<typeof Vertices.prototype.getData>;
