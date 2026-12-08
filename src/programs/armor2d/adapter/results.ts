import { atom } from "jotai";

import { ITrussSolverClasses, runTrussCase } from "@/shared/structural/results/trussRunner";
import { ISResults, emptyResults } from "@/shared/structural/results/types";

import { Armor2D } from "../logic/armor2D";
import { Vertices } from "../logic/vertices";
import { Edges } from "../logic/edges";
import { atomGetVertices } from "../store/vertices";
import { atomGetErrors } from "../store/errors/errors";
import { LOAD_CATEGORY, atomModelView } from "./model";

const solver = { Armor2D, Vertices, Edges } as unknown as ITrussSolverClasses;

export const atomTrussResults = atom<ISResults>((get) => {
  if (get(atomGetErrors).length > 0) return emptyResults(2, "Hay errores en los datos: revísalos en la pestaña Modelo.");
  const model = get(atomModelView);
  const springs: Record<string, { x: number; y: number }> = {};
  const prescribed: Record<string, { x: number; y: number }> = {};
  for (const v of get(atomGetVertices)) {
    springs[v.id] = { x: v.springX, y: v.springZ };
    prescribed[v.id] = { x: v.displacementX, y: v.displacementZ };
  }
  const run = runTrussCase(solver, model, { [LOAD_CATEGORY]: 1 }, { springs, prescribed });
  if (!run.ok) return { ...emptyResults(2, run.message), status: "unstable" };
  return { status: "ok", dofPerNode: 2, cases: [{ id: "loads", label: "Cargas" }], byCase: { loads: run.results } };
});
