import { atom } from "jotai";
import { atomGetEdges } from "../edges";
import { atomGetVertices } from "../vertices";
import { atomEffect } from "jotai-effect";
import { IErrorLogic, IErrorVertices } from "../../interfaces/errors";
import { atomGetAreDofDefinedByUser } from "../areDofDefinedByUser";
import { atomGetAreRestrictedOnTop } from "../areRestrictedsOnTop";

const now = new Date();

const atomLastUpdate = atom(now);

const atomGetLastUpdate = atom((get) => get(atomLastUpdate));

const atomSetLastUpdate = atom(null, (get, set, update: Date) => {
  set(atomLastUpdate, update);
});

const atomHasRecentUpdate = atom(false);

export const atomGetHasRecentUpdate = atom((get) => get(atomHasRecentUpdate));

const atomSetHasRecentUpdate = atom(null, (get, set, update: boolean) => {
  set(atomHasRecentUpdate, update);
});

export const atomEffectListener = atomEffect((get, set) => {
  get(atomGetEdges);
  get(atomGetVertices);
  get(atomGetAreDofDefinedByUser);
  get(atomGetAreRestrictedOnTop);

  // set(atomSetLastUpdate, new Date());
  set(atomSetHasRecentUpdate, true);

  setTimeout(() => {
    set(atomSetHasRecentUpdate, false);
  }, 2000);
});

export const atomGetDebounceError = atom<IErrorLogic[]>((get) => {
  const errors: IErrorLogic[] = [];

  const hasRecentUpdate = get(atomGetHasRecentUpdate);

  if (hasRecentUpdate) {
    errors.push({
      name: "Actualización reciente",
      message:
        "Se han realizado cambios recientes, espera unos segundos mientras se realizan los cálculos.",
      typeError: "logic",
      errorCode: "e100",
      severity: "warning",
    });
  }

  return errors;
});
