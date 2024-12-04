import { atom } from "jotai";
import { IInputReactVertices } from "../interfaces/vertices";
import { initialVerticesData } from "../data/currentData";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";
import { atomGetAreRestrictedOnTop } from "./areRestrictedsOnTop";
import { TAxisDOF } from "../interfaces/axis";
import { LoadType, loadTypesObject } from "../utils/loadTypes";

const atomVertices = atom<IInputReactVertices[]>(initialVerticesData);

export const atomGetVertices = atom((get) => get(atomVertices));

const axisCoordinates = ["x", "y"] as const;

type AxisDOF = (typeof axisDOF)[number];

const axisDOF = ["x", "y", "z"] as const;

type stringFields = "name";

type numberFields =
  | "coordinateX"
  | "coordinateY"
  | "seismicForce"
  | "springX"
  | "springY"
  | "springZ"
  | "userDOFX"
  | "userDOFY"
  | "userDOFZ";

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
    }: { value: number; index: number; loadType: LoadType; axis: AxisDOF },
  ) => {
    set(
      atomVertices,
      produce((draft) => {
        draft[index]["forces"][loadType][axis] = value; //[forces][typeLoad][axis] = 2;
      }),
    );
  },
);

export const atomSetVerticesDisplacements = atom(
  null,
  (
    _get,
    set,
    { value, index, axis }: { value: number; index: number; axis: AxisDOF },
  ) => {
    set(
      atomVertices,
      produce((draft) => {
        draft[index]["displacements"][axis] = value; //[forces][typeLoad][axis] = 2;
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

// export const atomSetVerticesBoolean = atom(
//   null,
//   (
//     _get,
//     set,
//     {
//       field,
//       value,
//       index,
//     }: { field: booleanFields; value: boolean; index: number },
//   ) => {
//     set(
//       atomVertices,
//       produce((draft) => {
//         draft[index][field] = value;
//       }),
//     );
//   },
// );

export const atomSetVerticesSwitchRestricted = atom(
  null,
  (_get, set, { index, axis }: { index: number; axis: TAxisDOF }) => {
    set(
      atomVertices,
      produce((draft) => {
        if (axis === "x") {
          if (draft[index].isRestrictedX === false) {
            for (let e of Object.keys(loadTypesObject) as LoadType[]) {
              draft[index]["forces"][e]["x"] = 0;
            }
            draft[index]["springX"] = 0;
          }
          if (draft[index].isRestrictedZ === true) {
            draft[index]["displacements"]["x"] = 0;
          }
          draft[index]["isRestrictedX"] = !draft[index].isRestrictedX;
        }

        if (axis === "y") {
          if (draft[index].isRestrictedY === false) {
            for (let e of Object.keys(loadTypesObject) as LoadType[]) {
              draft[index]["forces"][e]["y"] = 0;
            }
            draft[index]["springY"] = 0;
          }
          if (draft[index].isRestrictedY === true) {
            draft[index]["displacements"]["y"] = 0;
          }
          draft[index]["isRestrictedY"] = !draft[index].isRestrictedY;
        }

        if (axis === "z") {
          if (draft[index].isRestrictedZ === false) {
            for (let e of Object.keys(loadTypesObject) as LoadType[]) {
              draft[index]["forces"][e]["y"] = 0;
            }
            draft[index]["springZ"] = 0;
          }
          if (draft[index].isRestrictedZ === true) {
            draft[index]["displacements"]["z"] = 0;
          }
          draft[index]["isRestrictedZ"] = !draft[index].isRestrictedZ;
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
          name: `v${draft.length + 1}`,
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
          displacements: {
            x: 0,
            y: 0,
            z: 0,
          },
          isRestrictedX: false,
          isRestrictedY: false,
          isRestrictedZ: false,
          springX: 0,
          springY: 0,
          springZ: 0,
          userDOFX: draft.length * axisDOF.length + 1,
          userDOFY: draft.length * axisDOF.length + 2,
          userDOFZ: draft.length * axisDOF.length + 3,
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
      if (c.isRestrictedX) a++;
      if (c.isRestrictedY) a++;
      if (c.isRestrictedZ) a++;
      return a;
    }, 0);

    const numberOfUnrestricted = _get(atomGetVertices).reduce((a, c) => {
      if (!c.isRestrictedX) a++;
      if (!c.isRestrictedZ) a++;
      if (!c.isRestrictedZ) a++;
      return a;
    }, 0);

    set(
      atomVertices,
      produce((draft) => {
        if (areRestrictedOnTop) {
          draft.forEach((vertex) => {
            if (vertex.isRestrictedX) {
              vertex.userDOFX = restrictedCounter + 1;
              restrictedCounter++;
            } else {
              vertex.userDOFX = numberOfRestricted + unrestrictedCounter + 1;
              unrestrictedCounter++;
            }
            if (vertex.isRestrictedY) {
              vertex.userDOFY = restrictedCounter + 1;
              restrictedCounter++;
            } else {
              vertex.userDOFY = numberOfRestricted + unrestrictedCounter + 1;
              unrestrictedCounter++;
            }
            if (vertex.isRestrictedZ) {
              vertex.userDOFZ = restrictedCounter + 1;
              restrictedCounter++;
            } else {
              vertex.userDOFZ = numberOfRestricted + unrestrictedCounter + 1;
              unrestrictedCounter++;
            }
          });
        } else {
          draft.forEach((vertex) => {
            if (vertex.isRestrictedX) {
              vertex.userDOFX = numberOfUnrestricted + restrictedCounter + 1;
              restrictedCounter++;
            } else {
              vertex.userDOFX = unrestrictedCounter + 1;
              unrestrictedCounter++;
            }
            if (vertex.isRestrictedY) {
              vertex.userDOFY = numberOfUnrestricted + restrictedCounter + 1;
              restrictedCounter++;
            } else {
              vertex.userDOFY = unrestrictedCounter + 1;
              unrestrictedCounter++;
            }
            if (vertex.isRestrictedZ) {
              vertex.userDOFZ = numberOfUnrestricted + restrictedCounter + 1;
              restrictedCounter++;
            } else {
              vertex.userDOFZ = unrestrictedCounter + 1;
              unrestrictedCounter++;
            }
          });
        }
      }),
    );
  },
);

//TODO: Fixear bug, al eliminar un vertice, se eliminan los DOF de los vertices restantes, pero no se actualizan los DOF de los vertices restantes.
