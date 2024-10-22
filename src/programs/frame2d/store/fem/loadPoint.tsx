import { atom } from "jotai";
import { produce } from "immer";

import { atomFEM, FEMzero } from "./fem";
import { atomGetEdgeLength } from "../edges";

export const atomSetLoadPointAdd = atom(
  null,
  (_get, set, { index }: { index: number }) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[index].loads.point.push({
          load: 0,
          position: 0,
          FEM: FEMzero,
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
    { edgeIndex, loadIndex }: { edgeIndex: number; loadIndex: number },
  ) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[edgeIndex].loads.point.splice(loadIndex, 1);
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
    }: {
      edgeIndex: number;
      field: loadPointFields;
      value: number;
      loadIndex: number;
    },
  ) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[edgeIndex].loads.point[loadIndex][field] = value;
      }),
    );
    set(
      atomFEM,
      produce((draft) => {
        const p = draft[edgeIndex].loads.point[loadIndex]["load"];
        const a = draft[edgeIndex].loads.point[loadIndex]["position"];

        const edgesLength = _get(atomGetEdgeLength);
        const length = edgesLength![edgeIndex] || 0;
        const b = length - a;

        const iy = ((p * b ** 2) / length ** 3) * (length + 2 * a);
        const jy = ((p * a ** 2) / length ** 3) * (length + 2 * b);

        const iz = (p * a * b ** 2) / length ** 2;
        const jz = -(p * a ** 2 * b) / length ** 2;

        console.log({
          p,
          a,
        });

        draft[edgeIndex].loads.point[loadIndex].FEM.femIY = iy;
        draft[edgeIndex].loads.point[loadIndex].FEM.femJY = jy;

        draft[edgeIndex].loads.point[loadIndex].FEM.femIZ = iz;
        draft[edgeIndex].loads.point[loadIndex].FEM.femJZ = jz;
      }),
    );
  },
);
