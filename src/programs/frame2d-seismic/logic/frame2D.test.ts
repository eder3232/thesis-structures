import { describe, expect, it } from "vitest";

import * as seismicFrame from "./frame2D";
import * as seismicVertices from "./vertices";
import * as seismicEdges from "./edges";
import * as plainFrame from "../../frame2d/logic/frame2D";
import * as plainVertices from "../../frame2d/logic/vertices";
import * as plainEdges from "../../frame2d/logic/edges";
import { femUniformLoad } from "../../../shared/structural/fem/fixedEndForces";

/**
 * Casos de referencia de libro, resueltos con el mismo orden de llamadas que usa
 * store/results.tsx. Se prueban los dos solvers (frame2d y frame2d-seismic).
 */

type Solver = {
  Frame2D: typeof seismicFrame.Frame2D;
  Vertices: typeof seismicVertices.Vertices;
  Edges: typeof seismicEdges.Edges;
};

const solvers: [string, Solver][] = [
  ["frame2d-seismic", { ...seismicFrame, ...seismicVertices, ...seismicEdges }],
  [
    "frame2d",
    {
      ...plainFrame,
      ...plainVertices,
      ...plainEdges,
    } as unknown as Solver,
  ],
];

const E = 2e7;
const A = 0.1;
const I = 0.001;

interface INode {
  id: string;
  x: number;
  y: number;
  fixed: boolean;
}

interface IMember {
  id: string;
  from: string;
  to: string;
  /** Carga uniforme en ejes locales (positiva hacia −y local). */
  q: number;
}

function solve(
  solver: Solver,
  nodes: INode[],
  members: IMember[],
  isRestrictedAbove: boolean,
) {
  const lengthOf = (m: IMember) => {
    const a = nodes.find((n) => n.id === m.from)!;
    const b = nodes.find((n) => n.id === m.to)!;
    return Math.hypot(b.x - a.x, b.y - a.y);
  };

  const vertices = new solver.Vertices({ userHasDefinedDOF: false });
  for (const n of nodes) {
    vertices.add({
      id: n.id,
      coordinates: { x: n.x, y: n.y },
      forces: { x: 0, y: 0, z: 0 },
      displacements: { x: 0, y: 0, z: 0 },
      springs: { x: 0, y: 0, z: 0 },
      isRestrained: { x: n.fixed, y: n.fixed, z: n.fixed },
    });
  }

  const edges = new solver.Edges(vertices.getData());
  for (const m of members) {
    const fem = femUniformLoad(m.q, lengthOf(m));
    edges.add({
      id: m.id,
      from: m.from,
      to: m.to,
      area: A,
      elasticity: E,
      inertia: I,
      fixedEndMoments: {
        i: { x: fem.femIX, y: fem.femIY, z: fem.femIZ },
        j: { x: fem.femJX, y: fem.femJY, z: fem.femJZ },
      },
    });
  }

  const data = edges.getData();
  const frame = new solver.Frame2D(data);
  frame.generateLocals();
  frame.generateDataArray();
  frame.generateOrderOfDOF({ isRestrictedAbove });
  frame.generateDOFPointerInDataArray();
  frame.buildGlobal();
  frame.buildForces();
  frame.buildForcesFixedEndMoments();
  frame.buildDisplacements();
  frame.splitGlobal();
  const { ok } = frame.solveDisplacements();
  expect(ok).toBe(true);
  frame.solveForces();
  frame.joinGlobalForces();
  frame.joinGlobalDisplacements();
  frame.addDisplacementForEachEdge();
  const internal = frame.calculateInternalForces();

  const displacement = (nodeId: string, axis: "x" | "y" | "z") => {
    const dof = data.vertices.get(nodeId)!.DOF[axis].internal;
    const row = frame.solved.u.global[frame.utils.dofPointerInDataArray.get(dof)!];
    return Number(row[0]);
  };
  const endForces = (memberId: string) =>
    internal.get(memberId)!.solution.internalForces.map((r) => Number(r[0]));

  return { displacement, endForces };
}

const cases = solvers.flatMap(([name, solver]) =>
  [true, false].map(
    (above) =>
      [`${name}, restringidos ${above ? "arriba" : "abajo"}`, solver, above] as const,
  ),
);

describe.each(cases)("solver %s", (_name, solver, isRestrictedAbove) => {
  it("viga biempotrada con carga uniforme: δ = qL⁴/384EI y M = qL²/12", () => {
    const q = 10;
    const L = 6;
    const { displacement, endForces } = solve(
      solver,
      [
        { id: "n1", x: 0, y: 0, fixed: true },
        { id: "n2", x: L / 2, y: 0, fixed: false },
        { id: "n3", x: L, y: 0, fixed: true },
      ],
      [
        { id: "e1", from: "n1", to: "n2", q },
        { id: "e2", from: "n2", to: "n3", q },
      ],
      isRestrictedAbove,
    );

    expect(displacement("n2", "y")).toBeCloseTo(-(q * L ** 4) / (384 * E * I), 10);
    expect(displacement("n2", "z")).toBeCloseTo(0, 10);

    const [Ni, Vi, Mi] = endForces("e1");
    expect(Ni).toBeCloseTo(0, 6);
    expect(Vi).toBeCloseTo((q * L) / 2, 6);
    expect(Mi).toBeCloseTo((q * L ** 2) / 12, 6);
  });

  it("columna en voladizo con carga lateral uniforme (necesita Tᵀ en los FEM)", () => {
    const w = 5;
    const H = 4;
    const { displacement, endForces } = solve(
      solver,
      [
        { id: "base", x: 0, y: 0, fixed: true },
        { id: "top", x: 0, y: H, fixed: false },
      ],
      [{ id: "c1", from: "base", to: "top", q: w }],
      isRestrictedAbove,
    );

    // y local de una columna que sube apunta a −X: la carga (−y local) empuja hacia +X.
    expect(displacement("top", "x")).toBeCloseTo((w * H ** 4) / (8 * E * I), 10);
    expect(displacement("top", "y")).toBeCloseTo(0, 10);

    const [Ni, Vi, Mi, Nj, Vj, Mj] = endForces("c1");
    expect(Ni).toBeCloseTo(0, 6);
    expect(Vi).toBeCloseTo(w * H, 6);
    expect(Math.abs(Mi)).toBeCloseTo((w * H ** 2) / 2, 6);
    expect(Nj).toBeCloseTo(0, 6);
    expect(Vj).toBeCloseTo(0, 6);
    expect(Mj).toBeCloseTo(0, 6);
  });
});
