import { atom } from "jotai";

import { IProcedureResponseLike, procedureFromResponse } from "@/shared/structural/process/procedureFromStore";

import { atomGetResults } from "../store/results";
import { atomGetAreRestrictedOnTop } from "../store/areRestrictedsOnTop";
import { atomModelView } from "./model";

/** Datos del explorador interactivo del método de rigidez. */
export const atomProcedureData = atom((get) => {
  const response = get(atomGetResults);
  return procedureFromResponse(
    get(atomModelView),
    response.cases[response.combinationId] as unknown as IProcedureResponseLike,
    get(atomGetAreRestrictedOnTop),
    ["x", "y", "z"],
  );
});
