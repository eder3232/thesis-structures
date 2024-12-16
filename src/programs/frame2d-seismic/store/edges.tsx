import { atom } from "jotai";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";

import { initialEdgesData } from "../data/currentData";
import { ILoadsArray, ILoadsType, zeroLoads } from "../interfaces/loadTypes";
import { IInputReactEdges } from "../interfaces/edges";
import { atomGetVertices } from "./vertices";
// import { atomSetFEMAddRow, atomSetFEMRemoveRow } from "./fem/fem";
import { atomGetEdgesErrors } from "./errors/edgesErrors";
import { IFEM, zeroFEM } from "../interfaces/fem";
import { atomGetErrors } from "./errors/errors";
import { IInputReactVertices } from "../interfaces/vertices";
import { ILoadCategoriesTypes } from "../interfaces/loadCategories";
import { atomGetVerticesErrors } from "./errors/verticesErrors";
// import { atomGetResults } from "./results";

type stringFields = "name" | "from" | "to";

type numberFields = "area" | "elasticity" | "inertia";

export const atomEdges = atom<IInputReactEdges[]>(initialEdgesData);

export const atomGetEdges = atom((get) => get(atomEdges));

export function computeDataFromEdges({
  edges,
  vertices,
}: {
  edges: IInputReactEdges[];
  vertices: IInputReactVertices[];
}) {
  let isOk: boolean = true;

  const response: {
    length: number;
    isVertical: boolean;
    isHorizontal: boolean;
  }[] = [];

  for (const edge of edges) {
    const vertexFrom = vertices.find((vertex) => vertex.name === edge.from);
    const vertexTo = vertices.find((vertex) => vertex.name === edge.to);

    if (vertexFrom !== undefined && vertexTo !== undefined) {
      const xFrom = vertexFrom.coordinateX;
      const yFrom = vertexFrom.coordinateY;
      const xTo = vertexTo.coordinateX;
      const yTo = vertexTo.coordinateY;
      const length = Math.sqrt((xTo - xFrom) ** 2 + (yTo - yFrom) ** 2);

      const isVertical = xFrom === xTo;
      const isHorizontal = yFrom === yTo;

      response.push({ length, isVertical, isHorizontal });
    } else {
      isOk = false;
      break;
    }
  }

  return {
    isOk,
    payload: response,
  };
}

export const atomGetEdgeComputedAttributes = atom((get) => {
  const edges = get(atomGetEdges);
  const vertices = get(atomGetVertices);
  const edgesErrors = get(atomGetEdgesErrors);
  const verticesErrors = get(atomGetVerticesErrors);

  if (edgesErrors.length > 0 || verticesErrors.length > 0) {
    return { isOk: false, payload: [] };
  } else {
    return computeDataFromEdges({ edges, vertices });
  }
});

interface ISetReactEdgesString {
  field: stringFields;
  value: string;
  index: number;
}

export const atomSetEdgesString = atom(
  null,
  (_get, set, { field, value, index }: ISetReactEdgesString) => {
    set(
      atomEdges,
      produce((draft) => {
        draft[index][field] = value;
      }),
    );
  },
);

interface ISetReactEdgesNumber {
  field: numberFields;
  value: number;
  index: number;
}

export const atomSetEdgesNumber = atom(
  null,
  (_get, set, { field, value, index }: ISetReactEdgesNumber) => {
    set(
      atomEdges,
      produce((draft) => {
        draft[index][field] = value;
      }),
    );
  },
);

export const atomSetEdgesAllNumberBeams = atom(
  null,
  (
    _get,
    set,
    {
      area,
      elasticity,
      inertia,
    }: { area: number; elasticity: number; inertia: number },
  ) => {
    const errors = _get(atomGetErrors);

    if (errors.length > 0) {
      return;
    }

    const edges = _get(atomGetEdges);
    const vertices = _get(atomGetVertices);

    const dataFromEdges = computeDataFromEdges({ edges, vertices });

    if (dataFromEdges.isOk) {
      edges.map((edge, index) => {
        const edgeData = dataFromEdges.payload[index];
        if (edgeData.isHorizontal) {
          set(
            atomEdges,
            produce((draft) => {
              draft[index].area = area;
              draft[index].elasticity = elasticity;
              draft[index].inertia = inertia;
            }),
          );
        }
      });
    }
  },
);

export const atomSetEdgesAllNumberColumns = atom(
  null,
  (
    _get,
    set,
    {
      area,
      elasticity,
      inertia,
    }: { area: number; elasticity: number; inertia: number },
  ) => {
    const errors = _get(atomGetErrors);

    if (errors.length > 0) {
      return;
    }

    const edges = _get(atomGetEdges);
    const vertices = _get(atomGetVertices);

    const dataFromEdges = computeDataFromEdges({ edges, vertices });

    if (dataFromEdges.isOk) {
      edges.map((edge, index) => {
        const edgeData = dataFromEdges.payload[index];
        if (edgeData.isVertical) {
          set(
            atomEdges,
            produce((draft) => {
              draft[index].area = area;
              draft[index].elasticity = elasticity;
              draft[index].inertia = inertia;
            }),
          );
        }
      });
    }
  },
);

interface ISetReactEdgesCombobox {
  field: "from" | "to";
  value: string;
  index: number;
}

export const atomSetEdgesCombobox = atom(
  null,
  (_get, set, { field, value, index }: ISetReactEdgesCombobox) => {
    set(
      atomEdges,
      produce((draft) => {
        draft[index][field] = value;
      }),
    );
  },
);

export const atomSetEdgesAddNewRow = atom(null, (_get, set, index: number) => {
  set(
    atomEdges,
    produce((draft) => {
      const vertices = _get(atomGetVertices);

      const fistItem = vertices[0];
      const lastItem = vertices.at(-1);
      draft.splice(index + 1, 0, {
        id: uuidv4(),
        name: `e${draft.length + 1}`,
        from: fistItem?.name || "",
        to: lastItem?.name || "",
        area: 0,
        elasticity: 0,
        inertia: 0,
        fem: {
          dead: zeroLoads,
          live: zeroLoads,
        },
      });
    }),
  );
});

export const atomSetEdgesDeleteRow = atom(null, (_get, set, index: number) => {
  set(
    atomEdges,
    produce((draft) => {
      draft.splice(index, 1);
    }),
  );
});

export const atomGetTotalForces = atom((get) => {
  const edges = get(atomGetEdges);
  // const vertices = get(atomGetVertices);
  const edgesErrors = get(atomGetEdgesErrors);
  if (edgesErrors.length > 0) return [];

  const response: {
    dead: IFEM;
    live: IFEM;
    total: IFEM;
  }[] = edges.map((e) => {
    //(loop de arriba)Se busca devolver un array de igual dimension a los edges, en el cual cada edge debe tener el subtotal de cargas vivas, subtotal de cargas muertas y el totalTotal.
    const dead = Object.keys(e.fem.dead).reduce((a, c) => {
      //(loop de arriba)Se busca devolver un FEM con el total de las cargas muertas.
      const typed = c as ILoadsType;

      const totalForceForType = e.fem.dead[typed].reduce(
        //(loop de arriba)Se busca devolver la suma de FEM para cada tipo de carga.

        (a2, c2) => ({
          femIX: a2.femIX + c2.FEM.femIX,
          femIY: a2.femIY + c2.FEM.femIY,
          femIZ: a2.femIZ + c2.FEM.femIZ,
          femJX: a2.femIX + c2.FEM.femIX,
          femJY: a2.femIY + c2.FEM.femIY,
          femJZ: a2.femIZ + c2.FEM.femIZ,
        }),
        zeroFEM,
      );

      return {
        femIX: a.femIX + totalForceForType.femIX,
        femIY: a.femIY + totalForceForType.femIY,
        femIZ: a.femIZ + totalForceForType.femIZ,
        femJX: a.femJX + totalForceForType.femJX,
        femJY: a.femJY + totalForceForType.femJY,
        femJZ: a.femJZ + totalForceForType.femJZ,
      };
    }, zeroFEM);

    const live = Object.keys(e.fem.dead).reduce((a, c) => {
      const typed = c as ILoadsType;

      const totalForceForType = e.fem.live[typed].reduce(
        (a2, c2) => ({
          femIX: a2.femIX + c2.FEM.femIX,
          femIY: a2.femIY + c2.FEM.femIY,
          femIZ: a2.femIZ + c2.FEM.femIZ,
          femJX: a2.femJX + c2.FEM.femJX,
          femJY: a2.femJY + c2.FEM.femJY,
          femJZ: a2.femJZ + c2.FEM.femJZ,
        }),
        zeroFEM,
      );

      return {
        femIX: a.femIX + totalForceForType.femIX,
        femIY: a.femIY + totalForceForType.femIY,
        femIZ: a.femIZ + totalForceForType.femIZ,
        femJX: a.femJX + totalForceForType.femJX,
        femJY: a.femJY + totalForceForType.femJY,
        femJZ: a.femJZ + totalForceForType.femJZ,
      };
    }, zeroFEM);

    const total = {
      femIX: dead.femIX + live.femIX,
      femIY: dead.femIY + live.femIY,
      femIZ: dead.femIZ + live.femIZ,
      femJX: dead.femJX + live.femJX,
      femJY: dead.femJY + live.femJY,
      femJZ: dead.femJZ + live.femJZ,
    };

    return {
      dead,
      live,
      total,
    };
  });

  return response;
});
