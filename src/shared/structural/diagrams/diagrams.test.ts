import { describe, expect, it } from "vitest";

import {
  IFixedEndForces,
  femMomentLoad,
  femPartialUniformLoad,
  femPointLoad,
  femUniformLoad,
} from "../fem/fixedEndForces";
import {
  ILocalLoad,
  deflectedShape,
  extremes,
  internalForcesAt,
  sampleMember,
} from "./diagrams";

const L = 6;
const asEndForces = (f: IFixedEndForces) => [f.femIX, f.femIY, f.femIZ, f.femJX, f.femJY, f.femJZ];

/**
 * En una barra biempotrada sin desplazamientos, las fuerzas de extremo son los FEM.
 * El diagrama debe cerrar en el otro extremo: V(L) = −Vj y M(L) = Mj.
 */
const cases: [string, ILocalLoad, IFixedEndForces][] = [
  ["uniforme", { type: "uniform", value: 3 }, femUniformLoad(3, L)],
  ["puntual", { type: "point", value: 10, a: 2 }, femPointLoad(10, 2, L)],
  ["parcial", { type: "partial", value: 2, a: 1, b: 4 }, femPartialUniformLoad(2, 1, 4, L)],
  ["momento", { type: "moment", value: 5, a: 2 }, femMomentLoad(5, 2, L)],
];

describe("diagramas exactos", () => {
  it.each(cases)("carga %s: el diagrama cierra en el nudo j", (_n, load, fem) => {
    const input = { length: L, endForces: asEndForces(fem), loads: [load] };
    const end = internalForcesAt(input, L, "right");
    expect(end.V).toBeCloseTo(-fem.femJY, 9);
    expect(end.M).toBeCloseTo(fem.femJZ, 9);
    const start = internalForcesAt(input, 0, "left");
    expect(start.M).toBeCloseTo(-fem.femIZ, 9);
    expect(start.V).toBeCloseTo(fem.femIY, 9);
  });

  it("viga biempotrada con carga uniforme: M = −qL²/12 en apoyos y qL²/24 al centro", () => {
    const q = 3;
    const input = { length: L, endForces: asEndForces(femUniformLoad(q, L)), loads: [{ type: "uniform" as const, value: q }] };
    expect(internalForcesAt(input, L / 2).M).toBeCloseTo((q * L ** 2) / 24, 9);
    const { max, min } = extremes(input, "M");
    expect(max.value).toBeCloseTo((q * L ** 2) / 24, 6);
    expect(max.x).toBeCloseTo(L / 2, 6);
    expect(min.value).toBeCloseTo(-(q * L ** 2) / 12, 9);
  });

  it("la pendiente de M es V (dM/dx = V) entre cargas", () => {
    const input = { length: L, endForces: asEndForces(femUniformLoad(3, L)), loads: [{ type: "uniform" as const, value: 3 }] };
    const h = 1e-5;
    for (const x of [0.7, 2.1, 4.4]) {
      const dM = (internalForcesAt(input, x + h).M - internalForcesAt(input, x - h).M) / (2 * h);
      expect(dM).toBeCloseTo(internalForcesAt(input, x).V, 4);
    }
  });

  it("carga puntual: el cortante salta P y se muestrean ambos lados", () => {
    const fem = femPointLoad(10, 2, L);
    const input = { length: L, endForces: asEndForces(fem), loads: [{ type: "point" as const, value: 10, a: 2 }] };
    const left = internalForcesAt(input, 2, "left");
    const right = internalForcesAt(input, 2, "right");
    expect(left.V - right.V).toBeCloseTo(10, 9);
    const atJump = sampleMember(input).filter((s) => s.x === 2);
    expect(atJump).toHaveLength(2);
  });

  it("deformada de viga biempotrada con carga uniforme: δ = qL⁴/384EI al centro", () => {
    const q = 3;
    const EI = 2e4;
    const input = {
      length: L,
      endForces: asEndForces(femUniformLoad(q, L)),
      loads: [{ type: "uniform" as const, value: q }],
      EI,
      localDisp: [0, 0, 0, 0, 0, 0],
    };
    const shape = deflectedShape(input, 120);
    const mid = shape.find((p) => Math.abs(p.x - L / 2) < 1e-9)!;
    expect(mid.v).toBeCloseTo(-(q * L ** 4) / (384 * EI), 6);
    expect(shape.at(-1)!.v).toBeCloseTo(0, 12);
  });
});
