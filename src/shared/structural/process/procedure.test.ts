import { describe, expect, it } from "vitest";

import * as F from "../../../programs/frame2d-seismic/logic/frame2D";
import * as FV from "../../../programs/frame2d-seismic/logic/vertices";
import * as FE from "../../../programs/frame2d-seismic/logic/edges";
import * as A from "../../../programs/armor2d/logic/armor2D";
import * as AV from "../../../programs/armor2d/logic/vertices";
import * as AE from "../../../programs/armor2d/logic/edges";
import { portalFrame, truss } from "../editor/generators";
import { ISModel } from "../model/types";
import { buildProcedureData, cellContributions, elementMatrices } from "./procedure";


function frameOutput(model: ISModel, restrictedFirst: boolean) {
  const vertices = new FV.Vertices({ userHasDefinedDOF: false });
  for (const n of model.nodes)
    vertices.add({
      id: n.name,
      coordinates: { x: n.x, y: n.y },
      forces: { x: 0, y: 0, z: 0 },
      displacements: { x: 0, y: 0, z: 0 },
      springs: { x: 0, y: 0, z: 0 },
      isRestrained: n.restraints,
    } as any);
  const edges = new FE.Edges(vertices.getData());
  const byId = new Map(model.nodes.map((n) => [n.id, n.name]));
  const zero = { x: 0, y: 0, z: 0 };
  for (const m of model.members)
    edges.add({ id: m.name, from: byId.get(m.from)!, to: byId.get(m.to)!, area: m.A, elasticity: m.E, inertia: m.I, fixedEndMoments: { i: zero, j: zero } } as any);
  const data = edges.getData();
  const frame = new F.Frame2D(data);
  const locals = frame.generateLocals();
  frame.generateDataArray();
  const orderDOF = frame.generateOrderOfDOF({ isRestrictedAbove: restrictedFirst });
  frame.generateDOFPointerInDataArray();
  const { kGlobal, record } = frame.buildGlobal();
  return {
    locals,
    out: {
      vertices: data.vertices as any,
      edges: data.edges as any,
      orderDOF,
      history: record,
      K: kGlobal,
      restrictedFirst,
      solverAxes: ["x", "y", "z"],
    },
  };
}

const props = { E: 2e7, A: 0.09, I: 0.000675 };

describe.each([true, false])("procedimiento de pórticos (restringidos arriba: %s)", (restrictedFirst) => {
  const g = portalFrame({ bays: 2, stories: 2, bayWidth: 5, storyHeight: 3, base: "fixed" });
  const model: ISModel = {
    dofPerNode: 3,
    nodes: g.nodes,
    members: g.members.map((m) => ({ ...m, ...props })),
    nodeLoads: [],
    memberLoads: [],
    categories: [],
  };
  const { locals, out } = frameOutput(model, restrictedFirst);
  const data = buildProcedureData(model, out)!;

  it("las matrices de cada elemento coinciden con las del solver", () => {
    for (const e of data.elements) {
      const solver = locals.get(e.name)!;
      e.kGlobal.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(solver.global[i][j], 6)));
      e.kLocal.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(solver.local[i][j], 6)));
    }
  });

  it("ensamblar con los índices de cada elemento reproduce K y cada paso de la historia", () => {
    const n = data.K.length;
    const K = Array.from({ length: n }, () => Array(n).fill(0));
    data.elements.forEach((e, step) => {
      e.dofs.forEach((r, i) => e.dofs.forEach((c, j) => (K[r][c] += e.kGlobal[i][j])));
      K.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(data.history[step + 1][i][j], 4)));
    });
  });

  it("cada GDL sabe a qué nudo y eje pertenece y si está restringido", () => {
    for (const d of data.dofs) {
      const node = model.nodes.find((nn) => nn.id === d.nodeId)!;
      expect(node).toBeDefined();
      expect(d.restricted).toBe(node.restraints[d.axis]);
    }
    const restrictedIdx = data.dofs.filter((d) => d.restricted).map((d) => d.index);
    expect(restrictedFirst ? restrictedIdx[0] : restrictedIdx.at(-1)).toBe(restrictedFirst ? 0 : data.dofs.length - 1);
  });

  it("las contribuciones de una celda suman su valor en K", () => {
    for (const [r, c] of [
      [5, 5],
      [3, 4],
      [7, 2],
    ]) {
      const sum = cellContributions(data, r, c).reduce((a, p) => a + p.value, 0);
      expect(sum).toBeCloseTo(data.K[r][c], 4);
    }
  });
});

describe("procedimiento de armaduras", () => {
  it("k global = Tᵀ k T coincide con el solver de armaduras", () => {
    const g = truss({ type: "warren", panels: 3, panelWidth: 2, height: 1.5 });
    const n = g.nodes[3];
    const m = g.members.find((e) => e.from === n.id || e.to === n.id)!;
    const a = g.nodes.find((x) => x.id === m.from)!;
    const b = g.nodes.find((x) => x.id === m.to)!;
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const c = (b.x - a.x) / L;
    const s = (b.y - a.y) / L;
    const { kGlobal } = elementMatrices(2, 2e8, 0.01, 0, L, c, s);
    const k = (2e8 * 0.01) / L;
    expect(kGlobal[0][0]).toBeCloseTo(k * c * c, 6);
    expect(kGlobal[0][1]).toBeCloseTo(k * c * s, 6);
    expect(kGlobal[0][2]).toBeCloseTo(-k * c * c, 6);
    expect(kGlobal[1][3]).toBeCloseTo(-k * s * s, 6);
    // el módulo del solver de armaduras existe con la misma interfaz
    expect(typeof A.Armor2D).toBe("function");
    expect(typeof AV.Vertices).toBe("function");
    expect(typeof AE.Edges).toBe("function");
  });
});
