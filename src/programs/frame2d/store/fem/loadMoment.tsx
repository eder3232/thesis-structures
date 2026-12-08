import { atom } from "jotai";
import { produce } from "immer";

import { atomFEM, FEMzero } from "./fem";
import { atomGetEdgeLength } from "../edges";

export const atomSetLoadMomentAdd = atom(
  null,
  (_get, set, { index }: { index: number }) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[index].loads.moment.push({
          load: 0,
          position: 0,
          FEM: FEMzero,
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
    { edgeIndex, loadIndex }: { edgeIndex: number; loadIndex: number },
  ) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[edgeIndex].loads.moment.splice(loadIndex, 1);
      }),
    );
  },
);

type loadPointFields = "load" | "position";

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
        draft[edgeIndex].loads.moment[loadIndex][field] = value;
      }),
    );
    set(
      atomFEM,
      produce((draft) => {
        const m = draft[edgeIndex].loads.moment[loadIndex]["load"];
        const a = draft[edgeIndex].loads.moment[loadIndex]["position"];

        const edgesLength = _get(atomGetEdgeLength);
        const length = edgesLength![edgeIndex] || 0;
        const b = length - a;

        const iy = (-6 * m * a * b) / length ** 3;
        const jy = (6 * m * a * b) / length ** 3;

        const iz = ((m * b) / length) * ((3 * b) / length - 2);
        // Corregido: femJZ = (m·a/L)·(3a/L − 2) (antes usaba b y no cumplía el equilibrio).
        const jz = ((m * a) / length) * ((3 * a) / length - 2);

        draft[edgeIndex].loads.moment[loadIndex].FEM.femIY = iy;
        draft[edgeIndex].loads.moment[loadIndex].FEM.femJY = jy;

        draft[edgeIndex].loads.moment[loadIndex].FEM.femIZ = iz;
        draft[edgeIndex].loads.moment[loadIndex].FEM.femJZ = jz;
      }),
    );
  },
);
