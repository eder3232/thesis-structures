import { atom } from "jotai";
import { produce } from "immer";

import { atomFEM, FEMzero } from "./fem";
import { atomGetEdgeLength } from "../edges";

export const atomSetLoadDistributedIntermediateAdd = atom(
  null,
  (_get, set, { index }: { index: number }) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[index].loads.distributedIntermediate.push({
          load: 0,
          start: 0,
          end: 0,
          FEM: FEMzero,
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
    { edgeIndex, loadIndex }: { edgeIndex: number; loadIndex: number },
  ) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[edgeIndex].loads.distributedIntermediate.splice(loadIndex, 1);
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
    }: {
      edgeIndex: number;
      field: loadDistributedFields;
      value: number;
      loadIndex: number;
    },
  ) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[edgeIndex].loads.distributedIntermediate[loadIndex][field] =
          value;
      }),
    );

    set(
      atomFEM,
      produce((draft) => {
        const w =
          draft[edgeIndex].loads.distributedIntermediate[loadIndex].load;
        const edgesLength = _get(atomGetEdgeLength);
        const L = edgesLength![edgeIndex] || 0;

        const a =
          draft[edgeIndex].loads.distributedIntermediate[loadIndex].start;
        const b = draft[edgeIndex].loads.distributedIntermediate[loadIndex].end;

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

        draft[edgeIndex].loads.distributedIntermediate[loadIndex].FEM.femIY =
          iy;
        draft[edgeIndex].loads.distributedIntermediate[loadIndex].FEM.femJY =
          jy;

        draft[edgeIndex].loads.distributedIntermediate[loadIndex].FEM.femIZ =
          iz;
        draft[edgeIndex].loads.distributedIntermediate[loadIndex].FEM.femJZ =
          jz;
      }),
    );
  },
);
