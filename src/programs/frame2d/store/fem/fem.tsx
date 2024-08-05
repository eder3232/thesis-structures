import { atom } from "jotai";
import {
  atomGetEdgeLength,
  atomGetEdges,
  atomSetEdgesAddNewRow,
  atomSetEdgesNumber,
  atomSetEdgesUpdateFEMs,
} from "../edges";
import { initialEdgesData } from "../../data/exampleReact1";

import { produce } from "immer";
import { IFEM } from "../../interfaces/fem";

import { atomEffect } from "jotai-effect";

const FEMzero = {
  femIX: 0,
  femIY: 0,
  femIZ: 0,
  femJX: 0,
  femJY: 0,
  femJZ: 0,
};

interface IPointProperties {
  load: number;
  position: number;
  FEM: IFEM;
}

interface IDistributedProperties {
  load: number;
  FEM: IFEM;
}

interface IMomentProperties {
  load: number;
  position: number;
  FEM: IFEM;
}

interface IInputReactFEM {
  areUserInputCustomFEM: boolean;
  loads: {
    point: IPointProperties[];
    distributed: IDistributedProperties[];
    moment: IMomentProperties[];
  };
  customFEM: IFEM;
}

const atomFEM = atom<IInputReactFEM[]>(
  initialEdgesData.map((e) => ({
    areUserInputCustomFEM: false,
    loads: {
      point: [],
      distributed: [],
      moment: [],
    },
    customFEM: FEMzero,
  })),
);

export const atomGetFEM = atom((get) => get(atomFEM));

export const atomSumFEM = atom((get) => {
  const fem = get(atomFEM);
  return fem.map((e) => ({
    femIX:
      e.loads.point.reduce((acc, curr) => acc + curr.FEM.femIX, 0) +
      e.loads.distributed.reduce((acc, curr) => acc + curr.FEM.femIX, 0) +
      e.loads.moment.reduce((acc, curr) => acc + curr.FEM.femIX, 0),
    femIY:
      e.loads.point.reduce((acc, curr) => acc + curr.FEM.femIY, 0) +
      e.loads.distributed.reduce((acc, curr) => acc + curr.FEM.femIY, 0) +
      e.loads.moment.reduce((acc, curr) => acc + curr.FEM.femIY, 0),
    femIZ:
      e.loads.point.reduce((acc, curr) => acc + curr.FEM.femIZ, 0) +
      e.loads.distributed.reduce((acc, curr) => acc + curr.FEM.femIZ, 0) +
      e.loads.moment.reduce((acc, curr) => acc + curr.FEM.femIZ, 0),
    femJX:
      e.loads.point.reduce((acc, curr) => acc + curr.FEM.femJX, 0) +
      e.loads.distributed.reduce((acc, curr) => acc + curr.FEM.femJX, 0) +
      e.loads.moment.reduce((acc, curr) => acc + curr.FEM.femJX, 0),
    femJY:
      e.loads.point.reduce((acc, curr) => acc + curr.FEM.femJY, 0) +
      e.loads.distributed.reduce((acc, curr) => acc + curr.FEM.femJY, 0) +
      e.loads.moment.reduce((acc, curr) => acc + curr.FEM.femJY, 0),
    femJZ:
      e.loads.point.reduce((acc, curr) => acc + curr.FEM.femJZ, 0) +
      e.loads.distributed.reduce((acc, curr) => acc + curr.FEM.femJZ, 0) +
      e.loads.moment.reduce((acc, curr) => acc + curr.FEM.femJZ, 0),
  }));
});

const atomFinalFEM = atom((get) => {
  const sumFEM = get(atomSumFEM);
  const fem = get(atomFEM);

  return fem.map((e, i) => {
    if (e.areUserInputCustomFEM) {
      return e.customFEM;
    } else {
      return sumFEM[i];
    }
  });
});

export const atomEffectUpdateFEMs = atomEffect((get, set) => {
  const finalFEM = get(atomFinalFEM);
  set(atomSetEdgesUpdateFEMs, finalFEM);
});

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

export const atomSetFEMCustomFEM = atom(
  null,
  (
    _get,
    set,
    {
      field,
      index,
      value,
    }: { field: keyof IFEM; index: number; value: number },
  ) => {
    set(
      atomFEM,
      produce((draft) => {
        draft[index].customFEM[field] = value;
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
          customFEM: FEMzero,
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

        draft[edgeIndex].loads.point[loadIndex].FEM.femIY = iy;
        draft[edgeIndex].loads.point[loadIndex].FEM.femJY = jy;

        draft[edgeIndex].loads.point[loadIndex].FEM.femIZ = iz;
        draft[edgeIndex].loads.point[loadIndex].FEM.femJZ = jz;
      }),
    );
  },
);
