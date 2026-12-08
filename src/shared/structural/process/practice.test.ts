import { describe, expect, it } from "vitest";

import { elementMatrices } from "./procedure";
import {
  FRAME_GLOBAL_SYMBOLS,
  FRAME_LOCAL_SYMBOLS,
  LEVELS,
  diagnose,
  isCorrect,
  makeExercise,
  parseAnswer,
  rankOf,
  trussSymbol,
} from "./practice";

describe("modo práctica", () => {
  it("la tabla simbólica de la k global de pórtico coincide con Tᵀ·k·T", () => {
    for (const [dx, dy] of [
      [3, 4],
      [-3, 4],
      [0, 5],
      [4, -3],
    ]) {
      const L = Math.hypot(dx, dy);
      const c = dx / L;
      const s = dy / L;
      const E = 2e7;
      const A = 0.09;
      const I = 0.000675;
      const p = { a: (E * A) / L, b: (12 * E * I) / L ** 3, d: (6 * E * I) / L ** 2, e: (4 * E * I) / L, f: (2 * E * I) / L, c, s };
      const { kGlobal } = elementMatrices(3, E, A, I, L, c, s);
      FRAME_GLOBAL_SYMBOLS.forEach((row, i) => row.forEach(([, fn], j) => expect(fn(p)).toBeCloseTo(kGlobal[i][j], 6)));
    }
    expect(FRAME_GLOBAL_SYMBOLS[0][3][0]).toBe("−(a·c² + b·s²)");
    expect(FRAME_GLOBAL_SYMBOLS[0][2][0]).toBe("−d·s");
  });

  it("la tabla simbólica de la k local es simétrica y la de armadura tiene los signos por bloque", () => {
    FRAME_LOCAL_SYMBOLS.forEach((row, i) => row.forEach((t, j) => expect(t).toBe(FRAME_LOCAL_SYMBOLS[j][i])));
    expect(trussSymbol(0, 0)).toBe("EA/L · c²");
    expect(trussSymbol(0, 3)).toBe("−EA/L · c·s");
    expect(trussSymbol(3, 3)).toBe("EA/L · s²");
  });

  it.each(LEVELS.map((l) => l.id))("el nivel %s genera ejercicios válidos y reproducibles", (level) => {
    for (let seed = 1; seed < 30; seed++) {
      const ex = makeExercise(level, seed);
      const again = makeExercise(level, seed);
      expect(again.target.matrix).toEqual(ex.target.matrix);
      expect(ex.hidden.length).toBeGreaterThan(0);
      const keys = new Set(ex.hidden.map((h) => h.join(",")));
      expect(keys.size).toBe(ex.hidden.length);
      for (const [i, j] of ex.hidden) {
        expect(isCorrect(ex, i, j, ex.target.matrix[i][j])).toBe(true);
        expect(ex.hint(i, j).length).toBeGreaterThan(5);
      }
      // K y k globales son simétricas
      const m = ex.target.matrix;
      m.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(m[j][i], 6)));
    }
  });

  it("reconoce los errores típicos", () => {
    const ex = makeExercise("beam", 3);
    const [i, j] = ex.hidden.find(([a, b]) => Math.abs(ex.target.matrix[a][b]) > 0)!;
    const v = ex.target.matrix[i][j];
    expect(isCorrect(ex, i, j, v * 1.002)).toBe(true);
    expect(isCorrect(ex, i, j, v * 1.02)).toBe(false);
    expect(diagnose(ex, i, j, -v)).toMatch(/signo/);
    expect(diagnose(ex, i, j, 2 * v)).toMatch(/doble/);

    const frame = makeExercise("frame", 5);
    const cell = frame.hidden.find(([a, b]) => Math.abs(frame.alternatives![0].matrix[a][b] - frame.target.matrix[a][b]) > 1)!;
    if (cell) expect(diagnose(frame, cell[0], cell[1], frame.alternatives![0].matrix[cell[0]][cell[1]])).toMatch(/locales|celda|signo|doble|mitad/);
  });

  it("lee números y expresiones", () => {
    expect(parseAnswer("2e5*0.002/5")).toBeCloseTo(80);
    expect(parseAnswer("−12,5")).toBeCloseTo(-12.5);
    expect(parseAnswer("3/4")).toBeCloseTo(0.75);
    expect(parseAnswer("")).toBeNull();
    expect(parseAnswer("abc(")).toBeNull();
  });

  it("los rangos suben con la experiencia", () => {
    expect(rankOf(0).title).toBe("Aprendiz");
    expect(rankOf(350).title).toBe("Ensamblador");
    expect(rankOf(5000).to).toBeNull();
  });
});
