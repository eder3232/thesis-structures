import { ISModel } from "../model/types";
import { IProcedureData, ISolverOutput, buildProcedureData } from "./procedure";

/** Forma mínima de la respuesta de los stores de procedimiento de cada programa. */
export interface IProcedureResponseLike {
  data: { vertices: unknown; edges: unknown };
  results: {
    orderDOF: ISolverOutput["orderDOF"];
    k: { global: number[][] };
    utils: { kGlobalHistory: ISolverOutput["history"] };
  };
}

/** Datos del explorador desde la respuesta de un store (o null si K no se pudo armar). */
export function procedureFromResponse(
  model: ISModel,
  response: IProcedureResponseLike | undefined,
  restrictedFirst: boolean,
  solverAxes: string[],
): IProcedureData | null {
  if (!response) return null;
  const { vertices, edges } = response.data;
  if (!(vertices instanceof Map) || !(edges instanceof Map)) return null;
  try {
    return buildProcedureData(model, {
      vertices: vertices as ISolverOutput["vertices"],
      edges: edges as ISolverOutput["edges"],
      orderDOF: response.results.orderDOF ?? [],
      history: response.results.utils.kGlobalHistory ?? [],
      K: response.results.k.global ?? [],
      restrictedFirst,
      solverAxes,
    });
  } catch {
    return null;
  }
}
