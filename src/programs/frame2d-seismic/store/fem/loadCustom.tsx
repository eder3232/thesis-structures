import { atom } from "jotai";
import { ILoadCategoriesTypes } from "../../interfaces/loadCategories";
import { produce } from "immer";
import { atomEdges, atomGetEdges, computeDataFromEdges } from "../edges";
import { zeroFEM } from "../../interfaces/fem";
import { atomGetVertices } from "../vertices";

export const atomSetLoadCustomAdd = atom(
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
        draft[index]["fem"][loadCategory]["custom"].push({
          femIX: 0,
          femIY: 0,
          femIZ: 0,
          femJX: 0,
          femJY: 0,
          femJZ: 0,
          FEM: zeroFEM,
        });
      }),
    );
  },
);

export const atomSetLoadCustomDelete = atom(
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
        draft[edgeIndex]["fem"][loadCategory]["custom"].splice(loadIndex, 1);
      }),
    );
  },
);

type loadPointFields =
  | "femIX"
  | "femIX"
  | "femIY"
  | "femIZ"
  | "femJX"
  | "femJY"
  | "femJZ";

export const atomSetLoadCustomUpdate = atom(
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
        draft[edgeIndex]["fem"][loadCategory]["custom"][loadIndex][field] =
          value;
      }),
    );
    set(
      atomEdges,
      produce((draft) => {
        draft[edgeIndex]["fem"][loadCategory]["custom"][loadIndex]["FEM"][
          field
        ] = value;
      }),
    );
  },
);
