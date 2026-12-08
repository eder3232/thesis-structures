import { createStore } from "jotai";
import { describe, expect, it } from "vitest";

import { atomTruss3DResults } from "./results3d";

describe("resultados de la armadura 3D", () => {
  const r = createStore().get(atomTruss3DResults);

  it("se resuelve el ejemplo", () => {
    expect(r.ok).toBe(true);
    expect(r.bars.length).toBeGreaterThan(0);
  });

  it("cada nudo está en equilibrio: fuerzas de barras + carga + reacción = 0", () => {
    for (const n of r.nodes) {
      const sum = [...n.load].map((v, k) => v + n.reaction[k]);
      for (const b of r.bars) {
        const atI = b.i.every((v, k) => Math.abs(v - n.position[k]) < 1e-9);
        const atJ = b.j.every((v, k) => Math.abs(v - n.position[k]) < 1e-9);
        if (!atI && !atJ) continue;
        const L = Math.hypot(b.j[0] - b.i[0], b.j[1] - b.i[1], b.j[2] - b.i[2]);
        // la barra en tracción tira del nudo hacia el otro extremo
        const dir = [0, 1, 2].map((k) => (b.j[k] - b.i[k]) / L);
        dir.forEach((d, k) => (sum[k] += (atI ? 1 : -1) * b.N * d));
      }
      sum.forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-6 * Math.max(1, r.maxAxial)));
    }
  });
});
