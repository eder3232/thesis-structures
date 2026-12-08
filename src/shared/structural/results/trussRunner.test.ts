import { describe, expect, it } from "vitest";

import * as A from "../../../programs/armor2d/logic/armor2D";
import * as V from "../../../programs/armor2d/logic/vertices";
import * as E from "../../../programs/armor2d/logic/edges";
import { ISModel } from "../model/types";
import { truss } from "../editor/generators";
import { ITrussSolverClasses, runTrussCase } from "./trussRunner";

const solver = { ...A, ...V, ...E } as unknown as ITrussSolverClasses;
const r = (x: boolean, y: boolean) => ({ x, y, z: false });

describe("runTrussCase", () => {
  it("triángulo 3-4-5 con carga en el vértice: fuerzas de libro", () => {
    // A(0,0) articulado, B(8,0) rodillo, C(4,3) con P = 10 hacia abajo
    const model: ISModel = {
      dofPerNode: 2,
      nodes: [
        { id: "a", name: "A", x: 0, y: 0, restraints: r(true, true) },
        { id: "b", name: "B", x: 8, y: 0, restraints: r(false, true) },
        { id: "c", name: "C", x: 4, y: 3, restraints: r(false, false) },
      ],
      members: [
        { id: "ab", name: "AB", from: "a", to: "b", E: 2e8, A: 0.01, I: 0 },
        { id: "ac", name: "AC", from: "a", to: "c", E: 2e8, A: 0.01, I: 0 },
        { id: "bc", name: "BC", from: "b", to: "c", E: 2e8, A: 0.01, I: 0 },
      ],
      nodeLoads: [{ nodeId: "c", category: "loads", fx: 0, fy: -10, mz: 0 }],
      memberLoads: [],
      categories: [],
    };
    const run = runTrussCase(solver, model, { loads: 1 });
    if (!run.ok) throw new Error(run.message);
    const N = (id: string) => -run.results.members[id].endForces[0];
    // cada diagonal: N = −(P/2)/sen θ = −5/0.6; cuerda inferior: +5·(4/3)
    expect(N("ac")).toBeCloseTo(-25 / 3, 8);
    expect(N("bc")).toBeCloseTo(-25 / 3, 8);
    expect(N("ab")).toBeCloseTo(20 / 3, 8);
    expect(run.results.reactions.a.fy).toBeCloseTo(5, 8);
    expect(run.results.reactions.b.fy).toBeCloseTo(5, 8);
    expect(run.results.reactions.a.fx).toBeCloseTo(0, 8);
  });

  it("armadura Pratt generada: reacciones suman la carga", () => {
    const g = truss({ type: "pratt", panels: 6, panelWidth: 2, height: 2 });
    const model: ISModel = {
      dofPerNode: 2,
      nodes: g.nodes,
      members: g.members.map((m) => ({ ...m, E: 2e8, A: 0.01, I: 0 })),
      nodeLoads: g.nodes.filter((n) => n.y === 0 && !n.restraints.y).map((n) => ({ nodeId: n.id, category: "loads", fx: 0, fy: -4, mz: 0 })),
      memberLoads: [],
      categories: [],
    };
    const run = runTrussCase(solver, model, { loads: 1 });
    if (!run.ok) throw new Error(run.message);
    const total = Object.values(run.results.reactions).reduce((a, x) => a + x.fy, 0);
    expect(total).toBeCloseTo(4 * 5, 8);
  });
});
