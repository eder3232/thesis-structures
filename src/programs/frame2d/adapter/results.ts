import { atom } from "jotai";

import { IFixedEndForces } from "@/shared/structural/fem/fixedEndForces";
import { IFrameRunnerExtras, IFrameSolverClasses, runFrameCase } from "@/shared/structural/results/frameRunner";
import { ISResults, emptyResults } from "@/shared/structural/results/types";

import { Frame2D } from "../logic/frame2D";
import { Vertices } from "../logic/vertices";
import { Edges } from "../logic/edges";
import { atomGetVertices } from "../store/vertices";
import { atomGetEdges } from "../store/edges";
import { atomGetFEM } from "../store/fem/fem";
import { atomGetErrors } from "../store/errors/errors";
import { LOAD_CATEGORY, atomModelView } from "./model";

const solver = { Frame2D, Vertices, Edges } as unknown as IFrameSolverClasses;

/** Resortes, desplazamientos impuestos y FEM ingresados a mano (no están en el modelo común). */
export const atomFrameExtras = atom<IFrameRunnerExtras>((get) => {
  const vertices = get(atomGetVertices);
  const edges = get(atomGetEdges);
  const fem = get(atomGetFEM);
  const springs: NonNullable<IFrameRunnerExtras["springs"]> = {};
  const prescribed: NonNullable<IFrameRunnerExtras["prescribed"]> = {};
  for (const v of vertices) {
    springs[v.id] = { x: v.springX, y: v.springY, z: v.springZ };
    prescribed[v.id] = { x: v.displacementX, y: v.displacementY, z: v.displacementZ };
  }
  const extraFEM: Record<string, IFixedEndForces> = {};
  edges.forEach((e, i) => {
    if (fem[i]?.areUserInputCustomFEM) extraFEM[e.id] = fem[i].customFEM;
  });
  return { springs, prescribed, extraFEM };
});

export const atomFrameResults = atom<ISResults>((get) => {
  if (get(atomGetErrors).length > 0) return emptyResults(3, "Hay errores en los datos: revísalos en la pestaña Modelo.");
  const model = get(atomModelView);
  const run = runFrameCase(solver, model, { [LOAD_CATEGORY]: 1 }, get(atomFrameExtras));
  if (!run.ok) return { ...emptyResults(3, run.message), status: "unstable" };
  return {
    status: "ok",
    dofPerNode: 3,
    cases: [{ id: "loads", label: "Cargas" }],
    byCase: { loads: run.results },
  };
});
