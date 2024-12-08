import { atom } from "jotai";
import { produce } from "immer";
import { ILoadCategoriesTypes } from "../../interfaces/loadCategories";
import { atomEdges, atomGetEdges, computeDataFromEdges } from "../edges";
import { zeroFEM } from "../../interfaces/fem";
import { atomGetVertices } from "../vertices";

export const atomSetLoadDistributedIntermediateAdd = atom(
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
        draft[index]["fem"][loadCategory]["distributedIntermediate"].push({
          load: 0,
          start: 0,
          end: 0,
          FEM: zeroFEM,
        });
      }),
    );
  },
);

export const atomSetLoadDistributedIntermediateDelete = atom(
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
        draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"].splice(
          loadIndex,
          1,
        );
      }),
    );
  },
);

type loadDistributedFields = "load" | "start" | "end";

export const atomSetLoadDistributeIntermediatedUpdate = atom(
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
        draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"][
          loadIndex
        ][field] = value;
      }),
    );

    set(
      atomEdges,
      produce((draft) => {
        const w =
          draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"][
            loadIndex
          ].load;

        const a =
          draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"][
            loadIndex
          ].start;
        const b =
          draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"][
            loadIndex
          ].end;

        const edges = _get(atomGetEdges);
        const vertices = _get(atomGetVertices);
        const dataFromEdges = computeDataFromEdges({ edges, vertices });

        if (dataFromEdges.isOk === false) return;
        const L = dataFromEdges.payload[edgeIndex].length || 0;

        const iy =
          (w *
            (-(a ** 4) +
              2 * a ** 3 * L -
              2 * a * L ** 3 +
              b ** 4 -
              2 * b ** 3 * L +
              2 * b * L ** 3)) /
          (2 * L ** 3);

        const jy =
          (w * (a ** 4 - 2 * a ** 3 * L - b ** 3 * (b - 2 * L))) / (2 * L ** 3);

        const iz =
          (w / L ** 2) *
          ((L ** 2 / 2) * (b ** 2 - a ** 2) -
            ((2 * L) / 3) * (b ** 3 - a ** 3) +
            (b ** 4 - a ** 4) / 4);
        const jz =
          -(w / L ** 2) * ((L / 3) * (b ** 3 - a ** 3) - (b ** 4 - a ** 4) / 4);

        draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"][
          loadIndex
        ].FEM.femIY = iy;
        draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"][
          loadIndex
        ].FEM.femJY = jy;

        draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"][
          loadIndex
        ].FEM.femIZ = iz;
        draft[edgeIndex]["fem"][loadCategory]["distributedIntermediate"][
          loadIndex
        ].FEM.femJZ = jz;
      }),
    );
  },
);
