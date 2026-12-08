import { atom } from "jotai";
import { nextFreeName } from "@/shared/structural/model/geometry";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";

import { initialEdgesData } from "../data/currentData";
import { ILoadsArray, zeroLoads } from "../interfaces/loadTypes";
import { IInputReactEdges } from "../interfaces/edges";
import { atomGetVertices } from "./vertices";
// import { atomSetFEMAddRow, atomSetFEMRemoveRow } from "./fem/fem";
import { atomGetEdgesErrors } from "./errors/edgesErrors";
import { IFEM } from "../interfaces/fem";
import { atomGetErrors } from "./errors/errors";
import { IInputReactVertices } from "../interfaces/vertices";
import { ILoadCategoriesTypes } from "../interfaces/loadCategories";
import { atomGetVerticesErrors } from "./errors/verticesErrors";
import { computeLoadsFEM } from "../logic/loadsFEM";
import { sumFixedEndForces } from "../../../shared/structural/fem/fixedEndForces";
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
        name: nextFreeName("e", draft.map((x) => x.name)),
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
  const vertices = get(atomGetVertices);
  const edgesErrors = get(atomGetEdgesErrors);
  if (edgesErrors.length > 0) return [];

  // Los FEM se derivan de las cargas y de la longitud actual de cada barra.
  const dataFromEdges = computeDataFromEdges({ edges, vertices });
  if (!dataFromEdges.isOk) return [];

  const response: {
    dead: IFEM;
    live: IFEM;
    total: IFEM;
  }[] = edges.map((e, i) => {
    const length = dataFromEdges.payload[i].length;
    const dead = computeLoadsFEM(e.fem.dead, length);
    const live = computeLoadsFEM(e.fem.live, length);
    const total = sumFixedEndForces([dead, live]);

    return {
      dead,
      live,
      total,
    };
  });

  return response;
});
