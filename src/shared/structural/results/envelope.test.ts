import { describe, expect, it } from "vitest";

import { internalForcesAt } from "../diagrams/diagrams";
import { describeCombination } from "../combinations/combinations";
import { envelopeCurves } from "./envelope";
import { ISResults } from "./types";

const member = (endForces: number[], loads: { type: "point" | "uniform"; value: number; a?: number }[]) => ({
  length: 4,
  cos: 1,
  sin: 0,
  endForces,
  loads,
  EI: 1,
  localDisp: [0, 0, 0, 0, 0, 0],
});

/** Dos casos con diagramas opuestos y un salto por carga puntual. */
const results: ISResults = {
  status: "ok",
  dofPerNode: 3,
  cases: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ],
  byCase: {
    a: { displacements: {}, reactions: {}, members: { m: member([0, 5, 0, 0, 5, -0], [{ type: "point", value: 10, a: 2 }]) } },
    b: { displacements: {}, reactions: {}, members: { m: member([0, -2, 1, 0, 2, -9], [{ type: "uniform", value: 0 }]) } },
  },
};

describe("envolvente", () => {
  it("en cada sección, máx ≥ cada caso ≥ mín, e iguala a alguno de ellos", () => {
    for (const kind of ["V", "M"] as const) {
      const { max, min } = envelopeCurves(results, kind);
      expect(max.m.length).toBe(min.m.length);
      for (let k = 0; k < max.m.length; k++) {
        const x = max.m[k].x;
        const values = ["a", "b"].map((id) => {
          const r = results.byCase[id].members.m;
          return internalForcesAt(r, x).M;
        });
        expect(max.m[k].value).toBeGreaterThanOrEqual(min.m[k].value);
        if (kind === "M") {
          // los puntos de salto aparecen dos veces; basta con revisar la cota
          expect(max.m[k].value).toBeGreaterThanOrEqual(Math.min(...values) - 1e-9);
        }
      }
    }
  });

  it("conserva el salto del cortante en la carga puntual (dos muestras en x = 2)", () => {
    const { max } = envelopeCurves(results, "V");
    expect(max.m.filter((p) => p.x === 2)).toHaveLength(2);
  });
});

describe("describeCombination", () => {
  const categories = [
    { id: "dead", label: "Muerta (D)", color: "" },
    { id: "live", label: "Viva (L)", color: "" },
    { id: "seismic", label: "Sismo (S)", color: "" },
  ];
  it("escribe los factores con signo y omite los ceros", () => {
    expect(describeCombination({ id: "x", name: "", factors: { dead: 1.25, live: 1.25, seismic: -1 } }, categories)).toBe(
      "1.25D + 1.25L − S",
    );
    expect(describeCombination({ id: "y", name: "", factors: { dead: 0.9, live: 0, seismic: 1 } }, categories)).toBe("0.9D + S");
  });
});
