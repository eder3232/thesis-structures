import { describe, expect, it } from "vitest";
import {
  IFixedEndForces,
  femMomentLoad,
  femPartialUniformLoad,
  femPointLoad,
  femUniformLoad,
  localEndForcesToGlobal,
  sumFixedEndForces,
} from "./fixedEndForces";

const L = 6;

/**
 * Equilibrio de la barra biempotrada (ejes locales, antihorario positivo):
 * ΣFy = 0 y ΣM respecto al nudo i = 0, sabiendo la resultante de la carga.
 */
function expectEquilibrium(
  fem: IFixedEndForces,
  load: { forceDown: number; arm: number; clockwiseMoment?: number },
) {
  expect(fem.femIY + fem.femJY).toBeCloseTo(load.forceDown, 10);
  const momentAboutI =
    fem.femIZ +
    fem.femJZ +
    fem.femJY * L -
    load.forceDown * load.arm -
    (load.clockwiseMoment ?? 0);
  expect(momentAboutI).toBeCloseTo(0, 10);
}

describe("FEM de cargas en barra biempotrada", () => {
  it("carga uniforme: qL/2 y ±qL²/12", () => {
    const q = 3;
    const fem = femUniformLoad(q, L);
    expect(fem.femIY).toBeCloseTo((q * L) / 2);
    expect(fem.femJY).toBeCloseTo((q * L) / 2);
    expect(fem.femIZ).toBeCloseTo((q * L ** 2) / 12);
    expect(fem.femJZ).toBeCloseTo(-(q * L ** 2) / 12);
    expectEquilibrium(fem, { forceDown: q * L, arm: L / 2 });
  });

  it("carga puntual: Pab²/L² y equilibrio", () => {
    const p = 10;
    const a = 2;
    const fem = femPointLoad(p, a, L);
    expect(fem.femIZ).toBeCloseTo((p * a * (L - a) ** 2) / L ** 2);
    expect(fem.femJZ).toBeCloseTo(-(p * a ** 2 * (L - a)) / L ** 2);
    expectEquilibrium(fem, { forceDown: p, arm: a });
  });

  it("carga parcial: equilibrio y coincide con la uniforme si cubre toda la barra", () => {
    const w = 2;
    expectEquilibrium(femPartialUniformLoad(w, 1, 4, L), {
      forceDown: w * 3,
      arm: 2.5,
    });
    const full = femPartialUniformLoad(w, 0, L, L);
    const uniform = femUniformLoad(w, L);
    for (const key of Object.keys(uniform) as (keyof IFixedEndForces)[]) {
      expect(full[key]).toBeCloseTo(uniform[key], 10);
    }
  });

  it("momento concentrado: cumple el equilibrio (antes femJZ estaba mal)", () => {
    const m = 5;
    for (const a of [0, 1, 2, 3, 4.5, L]) {
      expectEquilibrium(femMomentLoad(m, a, L), {
        forceDown: 0,
        arm: 0,
        clockwiseMoment: m,
      });
    }
    // En el centro, cada extremo toma −m/4 (mismo sentido).
    const mid = femMomentLoad(m, L / 2, L);
    expect(mid.femIZ).toBeCloseTo(-m / 4);
    expect(mid.femJZ).toBeCloseTo(-m / 4);
    // Aplicado justo en el nudo i: el empotramiento i lo toma completo.
    const atI = femMomentLoad(m, 0, L);
    expect(atI.femIZ).toBeCloseTo(m);
    expect(atI.femJZ).toBeCloseTo(0);
  });

  it("longitud inválida devuelve ceros", () => {
    expect(sumFixedEndForces([femUniformLoad(3, 0), femPointLoad(1, 1, NaN)])).toEqual({
      femIX: 0,
      femIY: 0,
      femIZ: 0,
      femJX: 0,
      femJY: 0,
      femJZ: 0,
    });
  });
});

describe("localEndForcesToGlobal (Tᵀ)", () => {
  const fem = { i: { x: 1, y: 2, z: 3 }, j: { x: 4, y: 5, z: 6 } };

  it("barra horizontal: no cambia", () => {
    expect(localEndForcesToGlobal(fem, 1, 0)).toEqual(fem);
  });

  it("columna de abajo hacia arriba: y local apunta a −X global", () => {
    const g = localEndForcesToGlobal(fem, 0, 1);
    expect(g.i.x).toBeCloseTo(-2);
    expect(g.i.y).toBeCloseTo(1);
    expect(g.i.z).toBe(3);
    expect(g.j.x).toBeCloseTo(-5);
    expect(g.j.y).toBeCloseTo(4);
  });
});
