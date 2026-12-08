import { atom } from "jotai";
import { nextFreeName } from "@/shared/structural/model/geometry";
import { IInputReactVertices } from "../interfaces/vertices";
import { initialVerticesData } from "../data/currentData";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";
import { atomGetAreRestrictedOnTop } from "./areRestrictedsOnTop";
import {
  AxisCoordinatesArray,
  AxisDOFArray,
  createInitialValuesAxisDOF,
  TAxisDOF,
} from "../interfaces/axis";
import {
  ILoadCategoriesTypes,
  loadCategoriesObject,
} from "../interfaces/loadCategories";

export const atomVertices = atom<IInputReactVertices[]>(initialVerticesData);

export const atomGetVertices = atom((get) => get(atomVertices));

type stringFields = "name";

type numberFields = "coordinateX" | "coordinateY" | "seismicForce";

type booleanFields = "isRestrictedX" | "isRestrictedZ";

export const atomSetVerticesString = atom(
  null,
  (
    _get,
    set,
    {
      field,
      value,
      index,
    }: { field: stringFields; value: string; index: number },
  ) => {
    set(
      atomVertices,
      produce((draft) => {
        draft[index][field] = value;
      }),
    );
  },
);

export const atomSetVerticesNumber = atom(
  null,
  (
    _get,
    set,
    {
      field,
      value,
      index,
    }: { field: numberFields; value: number; index: number },
  ) => {
    set(
      atomVertices,
      produce((draft) => {
        draft[index][field] = value;
      }),
    );
  },
);

export const atomSetVerticesForces = atom(
  null,
  (
    _get,
    set,
    {
      value,
      index,
      loadType,
      axis,
    }: {
      value: number;
      index: number;
      loadType: ILoadCategoriesTypes;
      axis: TAxisDOF;
    },
  ) => {
    set(
      atomVertices,
      produce((draft) => {
        draft[index]["forces"][loadType][axis] = value; //[forces][typeLoad][axis] = 2;
      }),
    );
  },
);

type IKey = "displacements" | "springs" | "userDOF";

export const atomSetVerticesNumberWithFieldAndAxis = atom(
  null,
  (
    _get,
    set,
    {
      value,
      index,
      axis,
      field,
    }: { value: number; index: number; axis: TAxisDOF; field: IKey },
  ) => {
    set(
      atomVertices,
      produce((draft) => {
        draft[index][field][axis] = value; //[forces][typeLoad][axis] = 2;
      }),
    );
  },
);

export const atomSetVerticesSwitchRestricted = atom(
  null,
  (_get, set, { index, axis }: { index: number; axis: TAxisDOF }) => {
    set(
      atomVertices,
      produce((draft) => {
        for (let a of AxisDOFArray) {
          if (axis === a) {
            if (draft[index].isRestricted[a] === false) {
              for (let e of Object.keys(
                loadCategoriesObject,
              ) as ILoadCategoriesTypes[]) {
                draft[index]["forces"][e][a] = 0;
              }
              draft[index]["springs"][a] = 0;
            } else {
              draft[index]["displacements"][a] = 0;
            }
            draft[index]["isRestricted"][a] = !draft[index]["isRestricted"][a];
          }
        }
      }),
    );
  },
);

export const atomSetVerticesAddNewRow = atom(
  null,
  (_get, set, index: number) => {
    set(
      atomVertices,
      produce((draft) => {
        draft.splice(index + 1, 0, {
          id: uuidv4(),
          name: nextFreeName("v", draft.map((x) => x.name)),
          coordinateX: 0,
          coordinateY: 0,
          forces: {
            dead: {
              x: 0,
              y: 0,
              z: 0,
            },
            live: {
              x: 0,
              y: 0,
              z: 0,
            },
          },
          seismicForce: 0,
          displacements: createInitialValuesAxisDOF(0),
          isRestricted: createInitialValuesAxisDOF(false),
          springs: createInitialValuesAxisDOF(0),
          userDOF: {
            x: draft.length * AxisDOFArray.length + 1,
            y: draft.length * AxisDOFArray.length + 2,
            z: draft.length * AxisDOFArray.length + 3,
          },
        });
      }),
    );
  },
);

export const atomSetVerticesDeleteRow = atom(
  null,
  (_get, set, index: number) => {
    set(
      atomVertices,
      produce((draft) => {
        draft.splice(index, 1);
      }),
    );
    set(atomSetVerticesResetDofs, {
      areRestrictedOnTop: _get(atomGetAreRestrictedOnTop),
    });
  },
);

export const atomSetVerticesResetDofs = atom(
  null,
  (_get, set, { areRestrictedOnTop }: { areRestrictedOnTop: boolean }) => {
    let restrictedCounter = 0;
    let unrestrictedCounter = 0;

    const numberOfRestricted = _get(atomGetVertices).reduce((a, c) => {
      AxisDOFArray.forEach((axis) => {
        if (c.isRestricted[axis]) a++;
      });
      return a;
    }, 0);

    const numberOfUnrestricted = _get(atomGetVertices).reduce((a, c) => {
      AxisDOFArray.forEach((axis) => {
        if (!c.isRestricted[axis]) a++;
      });

      return a;
    }, 0);

    set(
      atomVertices,
      produce((draft) => {
        if (areRestrictedOnTop) {
          draft.forEach((vertex) => {
            AxisDOFArray.forEach((axis) => {
              if (vertex.isRestricted[axis]) {
                vertex.userDOF[axis] = restrictedCounter + 1;
                restrictedCounter++;
              } else {
                vertex.userDOF[axis] =
                  numberOfRestricted + unrestrictedCounter + 1;
                unrestrictedCounter++;
              }
            });
          });
        } else {
          draft.forEach((vertex) => {
            AxisDOFArray.forEach((axis) => {
              if (vertex.isRestricted[axis]) {
                vertex.userDOF[axis] =
                  numberOfUnrestricted + restrictedCounter + 1;
                restrictedCounter++;
              } else {
                vertex.userDOF[axis] = unrestrictedCounter + 1;
                unrestrictedCounter++;
              }
            });
          });
        }
      }),
    );
  },
);

//TODO: Fixear bug, al eliminar un vertice, se eliminan los DOF de los vertices restantes, pero no se actualizan los DOF de los vertices restantes.
