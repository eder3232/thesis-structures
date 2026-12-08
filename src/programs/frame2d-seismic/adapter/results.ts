import { atom } from "jotai";

import { IFixedEndForces, scaleFixedEndForces, sumFixedEndForces } from "@/shared/structural/fem/fixedEndForces";
import { IFrameRunnerExtras, IFrameSolverClasses, ILoadFactors, runFrameCase } from "@/shared/structural/results/frameRunner";
import { ISResults, emptyResults } from "@/shared/structural/results/types";

import { Frame2D } from "../logic/frame2D";
import { Vertices } from "../logic/vertices";
import { Edges } from "../logic/edges";
import { atomGetVertices } from "../store/vertices";
import { atomGetEdges } from "../store/edges";
import { atomGetErrors } from "../store/errors/errors";
import { describeCombination } from "@/shared/structural/combinations/combinations";

import { atomCombinations } from "../store/combinations";
import { atomModelView, seismicCategories } from "./model";

const solver = { Frame2D, Vertices, Edges } as unknown as IFrameSolverClasses;

/** Resortes, desplazamientos impuestos y FEM personalizados, que no están en el modelo común. */
export const atomSeismicExtras = atom((get) => {
  const vertices = get(atomGetVertices);
  const edges = get(atomGetEdges);
  const springs: NonNullable<IFrameRunnerExtras["springs"]> = {};
  const prescribed: NonNullable<IFrameRunnerExtras["prescribed"]> = {};
  for (const v of vertices) {
    springs[v.id] = { ...v.springs };
    prescribed[v.id] = { ...v.displacements };
  }
  const customFEM: Record<string, Partial<Record<"dead" | "live", IFixedEndForces>>> = {};
  for (const e of edges) {
    customFEM[e.id] = {
      dead: sumFixedEndForces(e.fem.dead.custom),
      live: sumFixedEndForces(e.fem.live.custom),
    };
  }
  return { springs, prescribed, customFEM };
});

export function extrasFor(
  extras: { springs: IFrameRunnerExtras["springs"]; prescribed: IFrameRunnerExtras["prescribed"]; customFEM: Record<string, Partial<Record<"dead" | "live", IFixedEndForces>>> },
  factors: ILoadFactors,
): IFrameRunnerExtras {
  const extraFEM: Record<string, IFixedEndForces> = {};
  for (const [id, byCategory] of Object.entries(extras.customFEM)) {
    extraFEM[id] = sumFixedEndForces(
      (["dead", "live"] as const).map((c) => scaleFixedEndForces(byCategory[c]!, factors[c] ?? 0)),
    );
  }
  return { springs: extras.springs, prescribed: extras.prescribed, extraFEM };
}

export const atomSeismicResults = atom<ISResults>((get) => {
  if (get(atomGetErrors).length > 0) return emptyResults(3, "Hay errores en los datos: revísalos en la pestaña Modelo.");
  const model = get(atomModelView);
  const extras = get(atomSeismicExtras);
  const out: ISResults = { status: "ok", dofPerNode: 3, cases: [], byCase: {} };
  // cada combinación se resuelve directamente con sus cargas factorizadas
  for (const c of get(atomCombinations)) {
    const run = runFrameCase(solver, model, c.factors, extrasFor(extras, c.factors));
    if (!run.ok) return { ...emptyResults(3, `${c.name}: ${run.message}`), status: "unstable" };
    out.cases.push({ id: c.id, label: c.name, detail: describeCombination(c, seismicCategories) });
    out.byCase[c.id] = run.results;
  }
  return out;
});
