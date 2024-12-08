import { atom } from "jotai";
import { produce } from "immer";

import { atomEdges, atomGetEdges, computeDataFromEdges } from "../edges";
import { ILoadCategoriesTypes } from "../../interfaces/loadCategories";
import { zeroFEM } from "../../interfaces/fem";
import { atomGetVertices } from "../vertices";

export const atomSetLoadDistributedAdd = atom(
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
        draft[index]["fem"][loadCategory]["distributedUniformly"].push({
          load: 0,
          FEM: zeroFEM,
        });
      }),
    );
  },
);

export const atomSetLoadDistributedDelete = atom(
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
        draft[edgeIndex]["fem"][loadCategory]["distributedUniformly"].splice(
          loadIndex,
          1,
        );
      }),
    );
  },
);

type loadDistributedFields = "load";

export const atomSetLoadDistributedUpdate = atom(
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
      field: loadDistributedFields;
      value: number;
      loadIndex: number;
      loadCategory: ILoadCategoriesTypes;
    },
  ) => {
    set(
      atomEdges,
      produce((draft) => {
        draft[edgeIndex]["fem"][loadCategory]["distributedUniformly"][
          loadIndex
        ][field] = value;
      }),
    );

    set(
      atomEdges,
      produce((draft) => {
        const q =
          draft[edgeIndex]["fem"][loadCategory]["distributedUniformly"][
            loadIndex
          ].load;
        const edges = _get(atomGetEdges);
        const vertices = _get(atomGetVertices);
        const dataFromEdges = computeDataFromEdges({ edges, vertices });

        if (dataFromEdges.isOk === false) return;

        const length = dataFromEdges.payload[edgeIndex].length || 0;

        const iy = (q * length) / 2;
        const jy = (q * length) / 2;

        const iz = (q * length ** 2) / 12;
        const jz = -(q * length ** 2) / 12;

        draft[edgeIndex]["fem"][loadCategory]["distributedUniformly"][
          loadIndex
        ].FEM.femIY = iy;
        draft[edgeIndex]["fem"][loadCategory]["distributedUniformly"][
          loadIndex
        ].FEM.femJY = jy;

        draft[edgeIndex]["fem"][loadCategory]["distributedUniformly"][
          loadIndex
        ].FEM.femIZ = iz;
        draft[edgeIndex]["fem"][loadCategory]["distributedUniformly"][
          loadIndex
        ].FEM.femJZ = jz;
      }),
    );
  },
);
