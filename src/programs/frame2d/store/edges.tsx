import { atom } from "jotai";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";

import { initialEdgesData } from "../data/currentData";
import { IInputReactEdges } from "../interfaces/edges";
import { atomGetVertices } from "./vertices";
import { atomSetFEMAddRow, atomSetFEMRemoveRow } from "./fem/fem";
import { atomGetEdgesErrors } from "./errors/edgesErrors";
import { IFEM } from "../interfaces/fem";
import { atomGetErrors } from "./errors/errors";
import { atomGetResults } from "./results";

type stringFields = "name" | "from" | "to";

type numberFields =
  | "area"
  | "elasticity"
  | "inertia"
  | "femIX"
  | "femIY"
  | "femIZ"
  | "femJX"
  | "femJY"
  | "femJZ";

const atomEdges = atom<IInputReactEdges[]>(initialEdgesData);

export const atomGetEdges = atom((get) => get(atomEdges));

export const atomGetEdgeLength = atom((get) => {
  const edges = get(atomGetEdges);
  const vertices = get(atomGetVertices);
  const edgesErrors = get(atomGetEdgesErrors);

  //TODO: PROBABLEMENTE AQUI SE GENERE UN ERROR
  if (edgesErrors.length > 0) return [];

  return edges.map((edge) => {
    const xFrom =
      vertices.find((vertex) => vertex.name === edge.from)?.coordinateX || 0;
    const yFrom =
      vertices.find((vertex) => vertex.name === edge.from)?.coordinateY || 0;
    const xTo =
      vertices.find((vertex) => vertex.name === edge.to)?.coordinateX || 0;
    const yTo =
      vertices.find((vertex) => vertex.name === edge.to)?.coordinateY || 0;

    const length = Math.sqrt((xTo - xFrom) ** 2 + (yTo - yFrom) ** 2);
    return length;
  });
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

    // if (errors.length > 0) {
    //   return;
    // }

    const results = _get(atomGetResults);

    const edgesFromResult = results.data.edges;

    const edges = _get(atomGetEdges);

    edges.map((edge, index) => {
      const edgeFromResult = edgesFromResult.get(edge.name);
      if (edgesFromResult === undefined) return;

      const isBeam =
        Math.abs(edgeFromResult!.cos) === 1 && edgeFromResult!.sin === 0;

      if (isBeam) {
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

    const results = _get(atomGetResults);

    const edgesFromResult = results.data.edges;

    const edges = _get(atomGetEdges);

    edges.map((edge, index) => {
      const edgeFromResult = edgesFromResult.get(edge.name);
      if (edgesFromResult === undefined) return;

      const isColumn =
        edgeFromResult!.cos === 0 && Math.abs(edgeFromResult!.sin) === 1;

      console.log(isColumn);
      console.log(edgeFromResult!.sin);
      console.log(edgeFromResult!.cos);
      if (isColumn) {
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
        femIX: 0,
        femIY: 0,
        femIZ: 0,
        femJX: 0,
        femJY: 0,
        femJZ: 0,
      });
    }),
  );

  set(atomSetFEMAddRow, { index });
});

export const atomSetEdgesDeleteRow = atom(null, (_get, set, index: number) => {
  set(
    atomEdges,
    produce((draft) => {
      draft.splice(index, 1);
    }),
  );

  set(atomSetFEMRemoveRow, { index });
});

export const atomSetEdgesUpdateFEMs = atom(null, (_get, set, FEMs: IFEM[]) => {
  set(
    atomEdges,
    produce((draft) => {
      draft.map((edge, index) => {
        edge.femIX = FEMs[index].femIX;
        edge.femIY = FEMs[index].femIY;
        edge.femIZ = FEMs[index].femIZ;
        edge.femJX = FEMs[index].femJX;
        edge.femJY = FEMs[index].femJY;
        edge.femJZ = FEMs[index].femJZ;
      });
    }),
  );
});
