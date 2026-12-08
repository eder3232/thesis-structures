import { describe, expect, it } from "vitest";

import * as seismicFrame from "../../../programs/frame2d-seismic/logic/frame2D";
import * as seismicVertices from "../../../programs/frame2d-seismic/logic/vertices";
import * as seismicEdges from "../../../programs/frame2d-seismic/logic/edges";
import * as plainFrame from "../../../programs/frame2d/logic/frame2D";
import * as plainVertices from "../../../programs/frame2d/logic/vertices";
import * as plainEdges from "../../../programs/frame2d/logic/edges";
import { ISModel } from "../model/types";
import { internalForcesAt } from "../diagrams/diagrams";
import { IFrameSolverClasses, runFrameCase } from "./frameRunner";

const solvers: [string, IFrameSolverClasses][] = [
  ["frame2d-seismic", { ...seismicFrame, ...seismicVertices, ...seismicEdges } as unknown as IFrameSolverClasses],
  ["frame2d", { ...plainFrame, ...plainVertices, ...plainEdges } as unknown as IFrameSolverClasses],
];

const fixed = { x: true, y: true, z: true };
const free = { x: false, y: false, z: false };
const props = { E: 2e7, A: 0.09, I: 0.000675 };

/** Pórtico de 6 m × 4 m empotrado, con carga lateral, cargas en viga y columna, y un momento. */
const portal: ISModel = {
  dofPerNode: 3,
  nodes: [
    { id: "n1", name: "v1", x: 0, y: 0, restraints: fixed },
    { id: "n2", name: "v2", x: 0, y: 4, restraints: free },
    { id: "n3", name: "v3", x: 6, y: 4, restraints: free },
    { id: "n4", name: "v4", x: 6, y: 0, restraints: fixed },
  ],
  members: [
    { id: "m1", name: "e1", from: "n1", to: "n2", ...props },
    { id: "m2", name: "e2", from: "n2", to: "n3", ...props },
    { id: "m3", name: "e3", from: "n3", to: "n4", ...props },
  ],
  nodeLoads: [
    { nodeId: "n2", category: "dead", fx: 5, fy: 0, mz: 0 },
    { nodeId: "n3", category: "live", fx: 0, fy: -3, mz: 2 },
  ],
  memberLoads: [
    { memberId: "m2", category: "dead", type: "uniform", value: 2 },
    { memberId: "m2", category: "live", type: "point", value: 4, a: 2 },
    { memberId: "m1", category: "dead", type: "partial", value: 1.5, a: 1, b: 3 },
    { memberId: "m3", category: "live", type: "moment", value: 3, a: 1.5 },
  ],
  categories: [],
};

describe.each(solvers)("runFrameCase con %s", (_name, solver) => {
  it("equilibrio global: reacciones + cargas = 0 (fuerzas y momentos)", () => {
    const factors = { dead: 1.4, live: 1.7 };
    const run = runFrameCase(solver, portal, factors);
    expect(run.ok).toBe(true);
    if (!run.ok) return;
    const r = run.results;

    // cargas totales en ejes globales y su momento respecto del origen
    let Fx = 0;
    let Fy = 0;
    let M0 = 0;
    for (const l of portal.nodeLoads) {
      const f = factors[l.category as "dead" | "live"];
      const n = portal.nodes.find((nn) => nn.id === l.nodeId)!;
      Fx += f * l.fx;
      Fy += f * l.fy;
      M0 += f * (l.mz + n.x * l.fy - n.y * l.fx);
    }
    for (const [id, m] of Object.entries(r.members)) {
      const member = portal.members.find((mm) => mm.id === id)!;
      const i = portal.nodes.find((n) => n.id === member.from)!;
      for (const l of m.loads) {
        // reduce cada carga a resultante + posición (cargas locales hacia −y local)
        let P = 0;
        let x = 0;
        let couple = 0;
        if (l.type === "uniform") [P, x] = [l.value * m.length, m.length / 2];
        if (l.type === "partial") [P, x] = [l.value * (l.b! - l.a!), (l.a! + l.b!) / 2];
        if (l.type === "point") [P, x] = [l.value, l.a!];
        if (l.type === "moment") couple = -l.value; // horario
        const fx = P * m.sin; // −y local = (sin, −cos)
        const fy = -P * m.cos;
        const px = i.x + x * m.cos;
        const py = i.y + x * m.sin;
        Fx += fx;
        Fy += fy;
        M0 += couple + px * fy - py * fx;
      }
    }
    for (const n of portal.nodes) {
      const R = r.reactions[n.id];
      Fx += R.fx;
      Fy += R.fy;
      M0 += R.mz + n.x * R.fy - n.y * R.fx;
    }
    expect(Fx).toBeCloseTo(0, 8);
    expect(Fy).toBeCloseTo(0, 8);
    expect(M0).toBeCloseTo(0, 8);
  });

  it("cada barra cierra su diagrama: M(L) = Mj y V(L) = −Vj", () => {
    const run = runFrameCase(solver, portal, { dead: 1, live: 1 });
    if (!run.ok) throw new Error(run.message);
    for (const m of Object.values(run.results.members)) {
      const end = internalForcesAt(m, m.length, "right");
      expect(end.M).toBeCloseTo(m.endForces[5], 8);
      expect(end.V).toBeCloseTo(-m.endForces[4], 8);
    }
  });

  it("viga biempotrada con carga uniforme: reacción qL/2 y momento qL²/12", () => {
    const beam: ISModel = {
      dofPerNode: 3,
      nodes: [
        { id: "a", name: "A", x: 0, y: 0, restraints: fixed },
        { id: "b", name: "B", x: 8, y: 0, restraints: fixed },
      ],
      members: [{ id: "m", name: "AB", from: "a", to: "b", ...props }],
      nodeLoads: [],
      memberLoads: [{ memberId: "m", category: "dead", type: "uniform", value: 3 }],
      categories: [],
    };
    const run = runFrameCase(solver, beam, { dead: 1 });
    if (!run.ok) throw new Error(run.message);
    expect(run.results.reactions.a.fy).toBeCloseTo(12, 9);
    expect(run.results.reactions.a.mz).toBeCloseTo(16, 9);
    expect(run.results.reactions.b.mz).toBeCloseTo(-16, 9);
    expect(run.results.displacements.a.uy).toBeCloseTo(0, 12);
  });
});
