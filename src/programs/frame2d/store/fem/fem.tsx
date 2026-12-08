import { atom } from "jotai";
import {
  atomGetEdgeLength,
  atomGetEdges,
  atomSetEdgesAddNewRow,
  atomSetEdgesNumber,
  atomSetEdgesUpdateFEMs,
} from "../edges";
// Debe venir del mismo ejemplo que las barras: antes usaba exampleReact1 mientras las barras
// usaban currentData y las listas podían no coincidir.
import { initialEdgesData } from "../../data/currentData";

import { produce } from "immer";
import { IFEM } from "../../interfaces/fem";

import { atomEffect } from "jotai-effect";
import {
  femMomentLoad,
  femPartialUniformLoad,
  femPointLoad,
  femUniformLoad,
  sumFixedEndForces,
} from "../../../../shared/structural/fem/fixedEndForces";

export const FEMzero = {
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

interface IDistributedIntermediateProperties {
  load: number;
  start: number;
  end: number;
  FEM: IFEM;
}

interface IMomentProperties {
  load: number;
  position: number;
  FEM: IFEM;
}

export interface IInputReactFEM {
  areUserInputCustomFEM: boolean;
  loads: {
    point: IPointProperties[];
    distributed: IDistributedProperties[];
    distributedIntermediate: IDistributedIntermediateProperties[];
    moment: IMomentProperties[];
  };
  customFEM: IFEM;
}

export const atomFEM = atom<IInputReactFEM[]>(
  initialEdgesData.map((e, i) => ({
    areUserInputCustomFEM: false,
    loads: {
      point: [],
      distributed: [],
      distributedIntermediate: [],
      moment: [],
    },
    customFEM: {
      femIX: initialEdgesData[i].femIX,
      femIY: initialEdgesData[i].femIY,
      femIZ: initialEdgesData[i].femIZ,
      femJX: initialEdgesData[i].femJX,
      femJY: initialEdgesData[i].femJY,
      femJZ: initialEdgesData[i].femJZ,
    },
  })),
);

export const atomGetFEM = atom((get) => get(atomFEM));

export const atomSumFEM = atom((get) => {
  const fem = get(atomFEM);
  const edgesLength = get(atomGetEdgeLength);
  // Los FEM se derivan de las cargas y de la longitud ACTUAL de cada barra
  // (antes se guardaban al escribir la carga y no incluían las cargas parciales).
  return fem.map((e, i) => {
    const length = edgesLength[i] ?? 0;
    return sumFixedEndForces([
      ...e.loads.point.map((l) => femPointLoad(l.load, l.position, length)),
      ...e.loads.distributed.map((l) => femUniformLoad(l.load, length)),
      ...e.loads.distributedIntermediate.map((l) =>
        femPartialUniformLoad(l.load, l.start, l.end, length),
      ),
      ...e.loads.moment.map((l) => femMomentLoad(l.load, l.position, length)),
    ]);
  });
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
            distributedIntermediate: [],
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
