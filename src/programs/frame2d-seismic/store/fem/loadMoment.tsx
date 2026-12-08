import { atom } from "jotai";
import { produce } from "immer";

import { atomEdges, atomGetEdges, computeDataFromEdges } from "../edges";
import { zeroFEM } from "../../interfaces/fem";
import { ILoadCategoriesTypes } from "../../interfaces/loadCategories";
import { atomGetVertices } from "../vertices";

export const atomSetLoadMomentAdd = atom(
  null,
  (
    _get,
    set,
    {
      index,
      loadCategory,
    }: { index: number; loadCategory: ILoadCategoriesTypes },
  ) => {
    set(
      atomEdges,
      produce((draft) => {
        draft[index]["fem"][loadCategory]["moment"].push({
          load: 0,
          position: 0,
          FEM: zeroFEM,
        });
      }),
    );
  },
);

export const atomSetLoadMomentDelete = atom(
  null,
  (
    _get,
    set,
    {
      edgeIndex,
      loadIndex,
      loadCategory,
    }: {
      edgeIndex: number;
      loadIndex: number;
      loadCategory: ILoadCategoriesTypes;
    },
  ) => {
    set(
      atomEdges,
      produce((draft) => {
        draft[edgeIndex]["fem"][loadCategory]["moment"].splice(loadIndex, 1);
      }),
    );
  },
);

type loadMomentFields = "load" | "position";

export const atomSetLoadMomentUpdate = atom(
  null,
  (
    _get,
    set,
    {
      edgeIndex,
      field,
      value,
      loadIndex,
      loadCategory,
    }: {
      edgeIndex: number;
      field: loadMomentFields;
      value: number;
      loadIndex: number;
      loadCategory: ILoadCategoriesTypes;
    },
  ) => {
    set(
      atomEdges,
      produce((draft) => {
        draft[edgeIndex]["fem"][loadCategory]["moment"][loadIndex][field] =
          value;
      }),
    );
    set(
      atomEdges,
      produce((draft) => {
        const m =
          draft[edgeIndex]["fem"][loadCategory]["moment"][loadIndex]["load"];
        const a =
          draft[edgeIndex]["fem"][loadCategory]["moment"][loadIndex][
            "position"
          ];

        const edges = _get(atomGetEdges);
        const vertices = _get(atomGetVertices);
        const dataFromEdges = computeDataFromEdges({ edges, vertices });

        if (dataFromEdges.isOk === false) return;

        const length = dataFromEdges.payload[edgeIndex].length || 0;
        const b = length - a;

        const iy = (-6 * m * a * b) / length ** 3;
        const jy = (6 * m * a * b) / length ** 3;

        const iz = ((m * b) / length) * ((3 * b) / length - 2);
        // Corregido: femJZ = (m·a/L)·(3a/L − 2) (antes usaba b y no cumplía el equilibrio).
        const jz = ((m * a) / length) * ((3 * a) / length - 2);

        draft[edgeIndex]["fem"][loadCategory]["moment"][loadIndex].FEM.femIY =
          iy;
        draft[edgeIndex]["fem"][loadCategory]["moment"][loadIndex].FEM.femJY =
          jy;

        draft[edgeIndex]["fem"][loadCategory]["moment"][loadIndex].FEM.femIZ =
          iz;
        draft[edgeIndex]["fem"][loadCategory]["moment"][loadIndex].FEM.femJZ =
          jz;
      }),
    );
  },
);
