import { atom } from "jotai";
import { ILoadCategoriesTypes } from "../../interfaces/loadCategories";
import { produce } from "immer";
import { atomEdges, atomGetEdges, computeDataFromEdges } from "../edges";
import { zeroFEM } from "../../interfaces/fem";
import { atomGetVertices } from "../vertices";

export const atomSetLoadPointAdd = atom(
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
        draft[index]["fem"][loadCategory]["point"].push({
          load: 0,
          position: 0,
          FEM: zeroFEM,
        });
      }),
    );
  },
);

export const atomSetLoadPointDelete = atom(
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
        draft[edgeIndex]["fem"][loadCategory]["point"].splice(loadIndex, 1);
      }),
    );
  },
);

type loadPointFields = "load" | "position";

export const atomSetLoadPointUpdate = atom(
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
      field: loadPointFields;
      value: number;
      loadIndex: number;
      loadCategory: ILoadCategoriesTypes;
    },
  ) => {
    set(
      atomEdges,
      produce((draft) => {
        draft[edgeIndex]["fem"][loadCategory]["point"][loadIndex][field] =
          value;
      }),
    );

    set(
      atomEdges,
      produce((draft) => {
        const p =
          draft[edgeIndex]["fem"][loadCategory]["point"][loadIndex]["load"];
        const a =
          draft[edgeIndex]["fem"][loadCategory]["point"][loadIndex]["position"];

        const edges = _get(atomGetEdges);
        const vertices = _get(atomGetVertices);
        const dataFromEdges = computeDataFromEdges({ edges, vertices });

        if (dataFromEdges.isOk === false) return;

        const length = dataFromEdges.payload[edgeIndex].length || 0;
        const b = length - a;

        const iy = ((p * b ** 2) / length ** 3) * (length + 2 * a);
        const jy = ((p * a ** 2) / length ** 3) * (length + 2 * b);

        const iz = (p * a * b ** 2) / length ** 2;
        const jz = -(p * a ** 2 * b) / length ** 2;

        draft[edgeIndex]["fem"][loadCategory]["point"][loadIndex].FEM.femIY =
          iy;
        draft[edgeIndex]["fem"][loadCategory]["point"][loadIndex].FEM.femJY =
          jy;

        draft[edgeIndex]["fem"][loadCategory]["point"][loadIndex].FEM.femIZ =
          iz;
        draft[edgeIndex]["fem"][loadCategory]["point"][loadIndex].FEM.femJZ =
          jz;
      }),
    );
  },
);
