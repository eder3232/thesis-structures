import { atom } from "jotai";
import {
  atomGetEdgeLength,
  atomGetEdges,
  atomSetEdgesAddNewRow,
} from "../edges";
import { initialEdgesData } from "../../data/exampleReact1";

import { produce } from "immer";

interface IFEM {
  fixedEndMomentsIX: number;
  fixedEndMomentsIY: number;
  fixedEndMomentsIZ: number;
  fixedEndMomentsJX: number;
  fixedEndMomentsJY: number;
  fixedEndMomentsJZ: number;
}

const FEMzero = {
  fixedEndMomentsIX: 0,
  fixedEndMomentsIY: 0,
  fixedEndMomentsIZ: 0,
  fixedEndMomentsJX: 0,
  fixedEndMomentsJY: 0,
  fixedEndMomentsJZ: 0,
};

interface IPointProperties {
  load: number;
  position: number;
  FEM: IFEM;
}

interface IInputReactFEM {
  areUserInputCustomFEM: boolean;
  loads: {
    point: IPointProperties[];
    distributed: IFEM[];
    moment: IFEM[];
  };
  totalFEM: IFEM;
  customFEM: IFEM;
  finalFEM: IFEM;
}

const atomFEM = atom<IInputReactFEM[]>(
  initialEdgesData.map((e) => ({
    areUserInputCustomFEM: false,
    loads: {
      point: [],
      distributed: [],
      moment: [],
    },
    totalFEM: FEMzero,
    customFEM: FEMzero,
    finalFEM: FEMzero,
  })),
);

export const atomGetFEM = atom((get) => get(atomFEM));

export const atomSetFEMAreUserInputCustomFEM = atom(
  null,
  (_get, set, { index, value }: { index: number; value: boolean }) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[index].areUserInputCustomFEM = value;
      }),
    );
  },
);

export const atomSetFEMAddRow = atom(
  null,
  (_get, set, { index }: { index: number }) => {
    set(
      atomFEM,
      produce((draft) => {
        draft.splice(index + 1, 0, {
          areUserInputCustomFEM: false,
          loads: {
            point: [],
            distributed: [],
            moment: [],
          },
          totalFEM: FEMzero,
          customFEM: FEMzero,
          finalFEM: FEMzero,
        });
      }),
    );
  },
);

export const atomSetFEMRemoveRow = atom(
  null,
  (_get, set, { index }: { index: number }) => {
    set(
      atomFEM,
      produce((draft) => {
        draft.splice(index, 1);
      }),
    );
  },
);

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

        const edgeLength = _get(atomGetEdgeLength);
        const length = edgeLength![edgeIndex] || 0;
        const b = length - a;

        const iy = (p * a * b ** 2) / length ** 2;
        const jy = (p * a ** 2 * b) / length ** 2;

        const iz = ((p * b ** 2) / length ** 3) * (length + 2 * a);
        const jz = ((p * a ** 2) / length ** 3) * (length + 2 * b);

        console.log({
          p,
          a,
          b,
        });

        draft[edgeIndex].loads.point[loadIndex].FEM.fixedEndMomentsIY = iy;
        draft[edgeIndex].loads.point[loadIndex].FEM.fixedEndMomentsJY = jy;

        draft[edgeIndex].loads.point[loadIndex].FEM.fixedEndMomentsIZ = iz;
        draft[edgeIndex].loads.point[loadIndex].FEM.fixedEndMomentsJZ = jz;
      }),
    );
  },
);
