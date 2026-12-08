import { evaluate } from "mathjs";

import { IProcedureData, cellContributions, elementMatrices } from "./procedure";

/**
 * Modo práctica: ejercicios con celdas ocultas que el estudiante completa. Cada
 * ejercicio trae la matriz correcta, las celdas a llenar, una pista por celda y una
 * forma de explicar los errores típicos (signo, coeficiente, olvidar transformar…).
 */
export type LevelId = "springs" | "truss" | "assembly" | "beam" | "frame";

export const LEVELS: { id: LevelId; title: string; description: string }[] = [
  { id: "springs", title: "Resortes", description: "Ensambla la K de resortes en serie." },
  { id: "truss", title: "Barra de armadura", description: "k global de una barra inclinada: EA/L por c², c·s o s²." },
  { id: "assembly", title: "Ensamblaje", description: "Suma la k global de cada barra en K." },
  { id: "beam", title: "Elemento de pórtico", description: "k local: EA/L, 12EI/L³, 6EI/L², 4EI/L y 2EI/L." },
  { id: "frame", title: "Pórtico inclinado", description: "k global = Tᵀ·k·T de una barra de pórtico." },
];

export interface IShownMatrix {
  caption: string;
  matrix: number[][];
  rowLabels: (string | number)[];
  colLabels: (string | number)[];
}

export interface IExercise {
  level: LevelId;
  statement: string;
  given: { label: string; value: string }[];
  context: IShownMatrix[];
  target: IShownMatrix;
  hidden: [number, number][];
  hint: (i: number, j: number) => string;
  /** Explicación específica del ejercicio para un valor equivocado (o null). */
  explain?: (i: number, j: number, value: number) => string | null;
  /** Matrices con las que se suele confundir la respuesta. */
  alternatives?: { matrix: number[][]; message: string }[];
}

// --- números al azar reproducibles ---------------------------------------------

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(r: () => number, items: T[]) => items[Math.floor(r() * items.length)];

function shuffle<T>(r: () => number, items: T[]) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Elige n celdas: primero de `preferred` (en desorden) y luego del resto. */
function chooseCells(r: () => number, preferred: [number, number][], others: [number, number][], n: number) {
  const chosen = shuffle(r, preferred).slice(0, n);
  if (chosen.length < n) chosen.push(...shuffle(r, others).slice(0, n - chosen.length));
  return chosen.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

const cells = (n: number, m = n) => Array.from({ length: n * m }, (_, k) => [Math.floor(k / m), k % m] as [number, number]);
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(6))));

// --- revisión de respuestas ------------------------------------------------------

/** Lee lo que escribió el estudiante: un número o una expresión (2e5*0.01/5, 3/4…). */
export function parseAnswer(text: string): number | null {
  const t = text.trim().replace(/,/g, ".").replace(/−/g, "-").replace(/×/g, "*");
  if (!t) return null;
  try {
    const v = evaluate(t);
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

const scaleOf = (m: number[][]) => Math.max(1, ...m.flat().map(Math.abs));

/** Acepta 0.5 % de error relativo (o un error minúsculo frente a la escala de la matriz si la celda vale 0). */
export function isClose(value: number, expected: number, scale: number) {
  return Math.abs(value - expected) <= Math.max(0.005 * Math.abs(expected), 1e-6 * scale);
}

export function isCorrect(ex: IExercise, i: number, j: number, value: number) {
  return isClose(value, ex.target.matrix[i][j], scaleOf(ex.target.matrix));
}

/** Por qué una respuesta está mal, si se reconoce un error típico. */
export function diagnose(ex: IExercise, i: number, j: number, value: number): string {
  const expected = ex.target.matrix[i][j];
  const scale = scaleOf(ex.target.matrix);
  const specific = ex.explain?.(i, j, value);
  if (specific) return specific;
  if (Math.abs(expected) > 1e-9 * scale) {
    if (isClose(value, -expected, scale)) return "El número está bien, pero el signo no.";
    if (isClose(value, 2 * expected, scale)) return "Te salió el doble: revisa el coeficiente (por ejemplo 4EI/L frente a 2EI/L).";
    if (isClose(value, expected / 2, scale)) return "Te salió la mitad: revisa el coeficiente (por ejemplo 2EI/L frente a 4EI/L).";
  } else if (Math.abs(value) > 1e-9 * scale) {
    return "Esta celda vale 0: ninguna rigidez relaciona estos dos GDL.";
  }
  for (const alt of ex.alternatives ?? []) {
    const v = alt.matrix[i]?.[j];
    if (v !== undefined && Math.abs(v - expected) > 1e-9 * scale && isClose(value, v, scale)) return alt.message;
  }
  const m = ex.target.matrix;
  for (let r = 0; r < m.length; r++)
    for (let c = 0; c < m[r].length; c++) {
      if (Math.abs(Math.abs(m[r][c]) - Math.abs(expected)) <= 1e-9 * scale) continue;
      if (isClose(value, m[r][c], scale))
        return `Ese número es el de la celda (${ex.target.rowLabels[r]}, ${ex.target.colLabels[c]}).`;
    }
  return "Todavía no. Puedes pedir una pista.";
}

// --- tablas simbólicas (también son las pistas) -----------------------------------

/** k local de pórtico en símbolos. */
export const FRAME_LOCAL_SYMBOLS = [
  ["EA/L", "0", "0", "−EA/L", "0", "0"],
  ["0", "12EI/L³", "6EI/L²", "0", "−12EI/L³", "6EI/L²"],
  ["0", "6EI/L²", "4EI/L", "0", "−6EI/L²", "2EI/L"],
  ["−EA/L", "0", "0", "EA/L", "0", "0"],
  ["0", "−12EI/L³", "−6EI/L²", "0", "12EI/L³", "−6EI/L²"],
  ["0", "6EI/L²", "2EI/L", "0", "−6EI/L²", "4EI/L"],
];

type Sym = [string, (p: { a: number; b: number; d: number; e: number; f: number; c: number; s: number }) => number];
const P = (a: number, b: number) => a + b;
const C2: Sym = ["a·c² + b·s²", ({ a, b, c, s }) => P(a * c * c, b * s * s)];
const S2: Sym = ["a·s² + b·c²", ({ a, b, c, s }) => P(a * s * s, b * c * c)];
const CS: Sym = ["(a − b)·c·s", ({ a, b, c, s }) => (a - b) * c * s];
const DS: Sym = ["d·s", ({ d, s }) => d * s];
const DC: Sym = ["d·c", ({ d, c }) => d * c];
const E: Sym = ["e", ({ e }) => e];
const F: Sym = ["f", ({ f }) => f];
const neg = ([t, fn]: Sym): Sym => [t.includes("+") ? `−(${t})` : `−${t}`, (p) => -fn(p)];

/**
 * k global de pórtico en símbolos (a = EA/L, b = 12EI/L³, d = 6EI/L², e = 4EI/L,
 * f = 2EI/L, c = cos θ, s = sen θ). Se prueba contra Tᵀ·k·T.
 */
export const FRAME_GLOBAL_SYMBOLS: Sym[][] = [
  [C2, CS, neg(DS), neg(C2), neg(CS), neg(DS)],
  [CS, S2, DC, neg(CS), neg(S2), DC],
  [neg(DS), DC, E, DS, neg(DC), F],
  [neg(C2), neg(CS), DS, C2, CS, DS],
  [neg(CS), neg(S2), neg(DC), CS, S2, neg(DC)],
  [neg(DS), DC, F, DS, neg(DC), E],
];

/** Fórmula de una celda de la k global de armadura. */
export function trussSymbol(i: number, j: number) {
  const sign = i < 2 === j < 2 ? "" : "−";
  const p = i % 2;
  const q = j % 2;
  const term = p === q ? (p === 0 ? "c²" : "s²") : "c·s";
  return `${sign}EA/L · ${term}`;
}

// --- generadores -----------------------------------------------------------------

const SPRING_K = [100, 150, 200, 250, 300, 400, 500];

function springsExercise(r: () => number): IExercise {
  const nSprings = pick(r, [2, 3]);
  const nodes = nSprings + 1;
  const springs = Array.from({ length: nSprings }, (_, k) => ({ name: String.fromCharCode(97 + k), i: k, j: k + 1, k: pick(r, SPRING_K) }));
  // a veces un resorte en paralelo entre el primer y el último nudo
  if (r() < 0.4) springs.push({ name: String.fromCharCode(97 + nSprings), i: 0, j: nodes - 1, k: pick(r, SPRING_K) });
  const K = Array.from({ length: nodes }, () => Array(nodes).fill(0));
  for (const s of springs) {
    K[s.i][s.i] += s.k;
    K[s.j][s.j] += s.k;
    K[s.i][s.j] -= s.k;
    K[s.j][s.i] -= s.k;
  }
  const labels = Array.from({ length: nodes }, (_, k) => k + 1);
  const all = cells(nodes).filter(([i, j]) => i <= j);
  const hidden = [
    ...chooseCells(r, all.filter(([i, j]) => i === j), [], 2),
    ...chooseCells(r, all.filter(([i, j]) => i !== j), [], 2),
  ];
  return {
    level: "springs",
    statement: "Completa la matriz de rigidez K de los resortes (un GDL por nudo).",
    given: springs.map((s) => ({ label: `Resorte ${s.name}: nudos ${s.i + 1}–${s.j + 1}`, value: `k = ${s.k}` })),
    context: [],
    target: { caption: "K", matrix: K, rowLabels: labels, colLabels: labels },
    hidden,
    hint: (i, j) => {
      if (i === j) {
        const at = springs.filter((s) => s.i === i || s.j === i).map((s) => s.name);
        return `En la diagonal se suman las k de todos los resortes que llegan al nudo ${i + 1}: ${at.join(" + ")}.`;
      }
      const between = springs.filter((s) => (s.i === i && s.j === j) || (s.i === j && s.j === i)).map((s) => s.name);
      return between.length
        ? `Fuera de la diagonal va −k del resorte que une los nudos ${i + 1} y ${j + 1} (${between.join(", ")}).`
        : `Ningún resorte une los nudos ${i + 1} y ${j + 1}.`;
    },
    explain: (i, j, value) => {
      if (i !== j) return null;
      const at = springs.filter((s) => s.i === i || s.j === i);
      if (at.length > 1 && at.some((s) => Math.abs(value - s.k) < 1e-9))
        return `Al nudo ${i + 1} llegan ${at.length} resortes: hay que sumar todas sus k.`;
      return null;
    },
  };
}

const DIRECTIONS: [number, number][] = [
  [3, 4],
  [4, 3],
  [-3, 4],
  [4, -3],
  [0, 4],
  [5, 0],
  [6, 8],
  [-4, 3],
];

function trussExercise(r: () => number): IExercise {
  const [dx, dy] = pick(r, DIRECTIONS);
  const E = 200000;
  const A = pick(r, [0.001, 0.0015, 0.002, 0.003]);
  const x0 = pick(r, [0, 1, 2]);
  const y0 = pick(r, [0, 1]);
  const L = Math.hypot(dx, dy);
  const { kGlobal } = elementMatrices(2, E, A, 0, L, dx / L, dy / L);
  const labels = ["Xᵢ", "Yᵢ", "Xⱼ", "Yⱼ"];
  const nonZero = cells(4).filter(([i, j]) => Math.abs(kGlobal[i][j]) > 1e-9);
  return {
    level: "truss",
    statement: "Completa la k global (4×4) de la barra de armadura.",
    given: [
      { label: "E", value: fmt(E) },
      { label: "A", value: fmt(A) },
      { label: "Nudo i", value: `(${x0}, ${y0})` },
      { label: "Nudo j", value: `(${x0 + dx}, ${y0 + dy})` },
    ],
    context: [],
    target: { caption: "k global", matrix: kGlobal, rowLabels: labels, colLabels: labels },
    hidden: chooseCells(r, nonZero, cells(4), 4),
    hint: (i, j) => `Celda = ${trussSymbol(i, j)}, con L = √(Δx² + Δy²), c = Δx/L y s = Δy/L.`,
    explain: (i, j, value) => {
      const k = (E * A) / L;
      return Math.abs(value - k) < 1e-6 * k || Math.abs(value + k) < 1e-6 * k
        ? "Ese es EA/L sin proyectar: falta multiplicar por c², c·s o s²."
        : null;
    },
  };
}

function frameProps(r: () => number) {
  return {
    E: pick(r, [2e7, 2.2e7, 2.5e7]),
    A: pick(r, [0.06, 0.09, 0.12]),
    I: pick(r, [0.00045, 0.000675, 0.0016]),
  };
}

const localLabels = ["uᵢ", "vᵢ", "θᵢ", "uⱼ", "vⱼ", "θⱼ"];
const globalLabels = ["Xᵢ", "Yᵢ", "θᵢ", "Xⱼ", "Yⱼ", "θⱼ"];

function beamExercise(r: () => number): IExercise {
  const { E, A, I } = frameProps(r);
  const L = pick(r, [3, 4, 5, 6]);
  const { kLocal } = elementMatrices(3, E, A, I, L, 1, 0);
  const nonZero = cells(6).filter(([i, j]) => Math.abs(kLocal[i][j]) > 1e-9);
  return {
    level: "beam",
    statement: "Completa la k local (6×6) del elemento de pórtico, en sus ejes x', y'.",
    given: [
      { label: "E", value: fmt(E) },
      { label: "A", value: fmt(A) },
      { label: "I", value: fmt(I) },
      { label: "L", value: fmt(L) },
    ],
    context: [],
    target: { caption: "k local", matrix: kLocal, rowLabels: localLabels, colLabels: localLabels },
    hidden: chooseCells(r, nonZero, cells(6), 5),
    hint: (i, j) => `Celda = ${FRAME_LOCAL_SYMBOLS[i][j]}.`,
  };
}

function frameExercise(r: () => number): IExercise {
  const { E, A, I } = frameProps(r);
  const [dx, dy] = pick(r, DIRECTIONS.filter(([x, y]) => x !== 0 && y !== 0).concat([[0, 4]]));
  const L = Math.hypot(dx, dy);
  const c = dx / L;
  const s = dy / L;
  const { kLocal, T, kGlobal } = elementMatrices(3, E, A, I, L, c, s);
  const nonZero = cells(6).filter(([i, j]) => Math.abs(kGlobal[i][j]) > 1e-9);
  return {
    level: "frame",
    statement: "Completa la k global (6×6) = Tᵀ·k·T de la barra de pórtico inclinada.",
    given: [
      { label: "E", value: fmt(E) },
      { label: "A", value: fmt(A) },
      { label: "I", value: fmt(I) },
      { label: "Δx, Δy", value: `${dx}, ${dy}` },
    ],
    context: [
      { caption: "k local", matrix: kLocal, rowLabels: localLabels, colLabels: localLabels },
      { caption: "T", matrix: T, rowLabels: localLabels, colLabels: globalLabels },
    ],
    target: { caption: "k global", matrix: kGlobal, rowLabels: globalLabels, colLabels: globalLabels },
    hidden: chooseCells(r, nonZero, cells(6), 5),
    hint: (i, j) =>
      `Celda = ${FRAME_GLOBAL_SYMBOLS[i][j][0]}, con a = EA/L, b = 12EI/L³, d = 6EI/L², e = 4EI/L, f = 2EI/L, c = cos θ y s = sen θ.`,
    alternatives: [{ matrix: kLocal, message: "Ese es el valor en ejes locales: falta transformar con Tᵀ·k·T." }],
  };
}

/** Ensamblaje: del modelo del estudiante o de una armadura de dos barras al azar. */
function assemblyExercise(r: () => number, data?: IProcedureData | null): IExercise {
  const source = data && data.elements.length > 0 && data.K.length <= 15 ? data : randomTrussData(r);
  const labels = source.dofs.map((d) => d.user);
  const n = source.K.length;
  const all = cells(n);
  const shared = all.filter(([i, j]) => cellContributions(source, i, j).length > 1);
  const touched = all.filter(([i, j]) => cellContributions(source, i, j).length === 1);
  const hidden = chooseCells(r, shared, [], 3).concat(chooseCells(r, touched, all, 2));
  const unique = Array.from(new Map(hidden.map((h) => [h.join(","), h])).values()) as [number, number][];
  return {
    level: "assembly",
    statement:
      source === data
        ? "Con tu propia estructura: completa las celdas de K sumando lo que aporta cada barra."
        : "Completa las celdas de K sumando lo que aporta cada barra en sus GDL.",
    given: source.elements.map((e) => ({ label: `Barra ${e.name}`, value: `GDL ${e.dofs.map((d) => source.dofs[d].user).join(", ")}` })),
    context: source.elements.map((e) => ({
      caption: `k global de ${e.name}`,
      matrix: e.kGlobal,
      rowLabels: e.dofs.map((d) => source.dofs[d].user),
      colLabels: e.dofs.map((d) => source.dofs[d].user),
    })),
    target: { caption: "K", matrix: source.K, rowLabels: labels, colLabels: labels },
    hidden: unique.sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    hint: (i, j) => {
      const parts = cellContributions(source, i, j);
      return parts.length
        ? `K[${labels[i]}, ${labels[j]}] recibe aportes de ${parts.map((p) => p.element.name).join(" y ")}: busca la fila ${labels[i]} y la columna ${labels[j]} en sus k globales y súmalas.`
        : `Ninguna barra une los GDL ${labels[i]} y ${labels[j]}: la celda vale 0.`;
    },
    explain: (i, j, value) => {
      const parts = cellContributions(source, i, j);
      if (parts.length < 2) return null;
      const scale = scaleOf(source.K);
      const alone = parts.find((p) => isClose(value, p.value, scale));
      return alone ? `Ese es solo el aporte de ${alone.element.name}: falta sumar el de las otras barras.` : null;
    },
  };
}

function randomTrussData(r: () => number): IProcedureData {
  const top = pick(r, [
    [0, 3],
    [2, 3],
    [4, 3],
    [2, 2],
  ]);
  const nodes = [
    { id: "n1", name: "1", x: 0, y: 0 },
    { id: "n2", name: "2", x: 4, y: 0 },
    { id: "n3", name: "3", x: top[0], y: top[1] },
  ];
  const bars: [number, number][] = r() < 0.5 ? [[0, 2], [1, 2]] : [[0, 2], [1, 2], [0, 1]];
  const E = 200000;
  const A = pick(r, [0.001, 0.002]);
  const dofs = nodes.flatMap((node, k) =>
    (["x", "y"] as const).map((axis, a) => ({ index: 2 * k + a, user: 2 * k + a + 1, nodeId: node.id, axis, restricted: false })),
  );
  const K = Array.from({ length: 6 }, () => Array(6).fill(0));
  const elements = bars.map(([a, b], k) => {
    const dx = nodes[b].x - nodes[a].x;
    const dy = nodes[b].y - nodes[a].y;
    const L = Math.hypot(dx, dy);
    const m = elementMatrices(2, E, A, 0, L, dx / L, dy / L);
    const idx = [2 * a, 2 * a + 1, 2 * b, 2 * b + 1];
    idx.forEach((ri, i) => idx.forEach((ci, j) => (K[ri][ci] += m.kGlobal[i][j])));
    return { memberId: `b${k}`, name: `e${k + 1}`, E, A, I: 0, length: L, cos: dx / L, sin: dy / L, ...m, dofs: idx };
  });
  return {
    dofPerNode: 2,
    model: { dofPerNode: 2, nodes: [], members: [], nodeLoads: [], memberLoads: [], categories: [] },
    dofs,
    elements,
    history: [],
    K,
    restrictedFirst: false,
  };
}

export function makeExercise(level: LevelId, seed: number, data?: IProcedureData | null): IExercise {
  const r = rng(seed);
  switch (level) {
    case "springs":
      return springsExercise(r);
    case "truss":
      return trussExercise(r);
    case "assembly":
      return assemblyExercise(r, data);
    case "beam":
      return beamExercise(r);
    case "frame":
      return frameExercise(r);
  }
}

// --- puntaje -------------------------------------------------------------------------

export interface IPracticeProgress {
  xp: number;
  streak: number;
  bestStreak: number;
  solved: Partial<Record<LevelId, number>>;
}

export const emptyProgress = (): IPracticeProgress => ({ xp: 0, streak: 0, bestStreak: 0, solved: {} });

/** Puntos por celda: a la primera 10, tras un error 5, con pista 3, viendo la respuesta 0. */
export function cellPoints(state: { mistakes: number; hinted: boolean; revealed: boolean }) {
  if (state.revealed) return 0;
  if (state.hinted) return 3;
  return state.mistakes === 0 ? 10 : 5;
}

/** Nivel del jugador según la experiencia acumulada. */
export function rankOf(xp: number) {
  const ranks = [
    [0, "Aprendiz"],
    [100, "Calculista"],
    [300, "Ensamblador"],
    [700, "Analista matricial"],
    [1500, "Maestro de la rigidez"],
  ] as const;
  let current: (typeof ranks)[number] = ranks[0];
  let next: (typeof ranks)[number] | undefined;
  for (let k = 0; k < ranks.length; k++) {
    if (xp >= ranks[k][0]) {
      current = ranks[k];
      next = ranks[k + 1];
    }
  }
  return { title: current[1], from: current[0], to: next?.[0] ?? null };
}
