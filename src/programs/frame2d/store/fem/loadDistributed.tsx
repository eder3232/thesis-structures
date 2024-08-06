import { atom } from "jotai";
import { produce } from "immer";

import { atomFEM, FEMzero } from "./fem";
import { atomGetEdgeLength } from "../edges";

export const atomSetLoadDistributedAdd = atom(
  null,
  (_get, set, { index }: { index: number }) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[index].loads.distributed.push({
          load: 0,
          FEM: FEMzero,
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
    { edgeIndex, loadIndex }: { edgeIndex: number; loadIndex: number },
  ) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[edgeIndex].loads.distributed.splice(loadIndex, 1);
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
        draft[edgeIndex].loads.distributed[loadIndex][field] = value;
      }),
    );

    set(
      atomFEM,
      produce((draft) => {
        const q = draft[edgeIndex].loads.distributed[loadIndex].load;
        const edgesLength = _get(atomGetEdgeLength);
        const length = edgesLength![edgeIndex] || 0;

        const iy = (q * length) / 2;
        const jy = (q * length) / 2;

        const iz = (q * length ** 2) / 12;
        const jz = -(q * length ** 2) / 12;

        draft[edgeIndex].loads.distributed[loadIndex].FEM.femIY = iy;
        draft[edgeIndex].loads.distributed[loadIndex].FEM.femJY = jy;

        draft[edgeIndex].loads.distributed[loadIndex].FEM.femIZ = iz;
        draft[edgeIndex].loads.distributed[loadIndex].FEM.femJZ = jz;
      }),
    );
  },
);
