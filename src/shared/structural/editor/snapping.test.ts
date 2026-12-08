import { describe, expect, it } from "vitest";

import { ISModel } from "../model/types";
import { snapPoint, splitLoads, splitMemberActions } from "./snapping";

const free = { x: false, y: false, z: false };
const model: ISModel = {
  dofPerNode: 3,
  nodes: [
    { id: "a", name: "v1", x: 0, y: 0, restraints: free },
    { id: "b", name: "v2", x: 6, y: 0, restraints: free },
  ],
  members: [{ id: "m", name: "e1", from: "a", to: "b", E: 1, A: 2, I: 3 }],
  nodeLoads: [],
  memberLoads: [
    { memberId: "m", category: "dead", type: "uniform", value: 2 },
    { memberId: "m", category: "live", type: "point", value: 5, a: 4 },
  ],
  categories: [],
};

const opts = { tolerance: 0.3, gridStep: 0.5 };

describe("ajuste automático", () => {
  it("prioriza un nudo cercano", () => {
    const s = snapPoint(model, { x: 5.8, y: 0.1 }, opts);
    expect(s).toMatchObject({ kind: "node", nodeId: "b", point: { x: 6, y: 0 } });
  });

  it("detecta el punto medio de una barra", () => {
    expect(snapPoint(model, { x: 3.1, y: 0.05 }, opts)).toMatchObject({ kind: "midpoint", memberId: "m", t: 0.5 });
  });

  it("sobre una barra, redondea la distancia desde i a la cuadrícula", () => {
    const s = snapPoint(model, { x: 1.4, y: 0.1 }, opts);
    expect(s.kind).toBe("member");
    expect(s.point.x).toBeCloseTo(1.5, 9);
    expect(s.point.y).toBeCloseTo(0, 9);
  });

  it("ajusta a 45° desde el inicio y redondea la longitud", () => {
    const s = snapPoint(model, { x: 2.1, y: 4.9 }, { ...opts, from: { x: 0, y: 3 } });
    expect(s.kind).toBe("angle");
    expect(s.point.x).toBeCloseTo(s.point.y - 3, 9);
  });

  it("si no hay nada cerca, usa la cuadrícula", () => {
    expect(snapPoint(model, { x: 2.26, y: 3.74 }, opts)).toMatchObject({ kind: "grid", point: { x: 2.5, y: 3.5 } });
  });
});

describe("partir una barra", () => {
  it("reparte cargas uniformes, parciales y puntuales", () => {
    const { first, second } = splitLoads(
      [
        { type: "uniform", value: 2 },
        { type: "partial", value: 3, a: 1, b: 5 },
        { type: "point", value: 4, a: 4.5 },
        { type: "moment", value: 1, a: 2 },
      ],
      3,
      6,
    );
    expect(first).toEqual([
      { type: "uniform", value: 2 },
      { type: "partial", value: 3, a: 1, b: 3 },
      { type: "moment", value: 1, a: 2 },
    ]);
    expect(second).toEqual([
      { type: "uniform", value: 2 },
      { type: "partial", value: 3, a: 0, b: 2 },
      { type: "point", value: 4, a: 1.5 },
    ]);
  });

  it("crea el nudo, dos barras con las mismas propiedades y borra la original", () => {
    const actions = splitMemberActions(model, "m", 0.5, { node: "n", first: "m1", second: "m2" })!;
    expect(actions[0]).toEqual({ type: "addNode", x: 3, y: 0, id: "n" });
    expect(actions).toContainEqual({ type: "updateMember", id: "m2", E: 1, A: 2, I: 3 });
    expect(actions).toContainEqual({ type: "setMemberLoads", id: "m2", category: "live", loads: [{ type: "point", value: 5, a: 1 }] });
    expect(actions.at(-1)).toEqual({ type: "deleteMember", id: "m" });
  });
});
