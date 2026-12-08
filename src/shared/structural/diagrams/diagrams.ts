/**
 * Fuerzas internas exactas a lo largo de una barra a partir de las fuerzas en sus
 * extremos (las que entrega el método de rigidez) y de las cargas aplicadas.
 *
 * Entradas en ejes LOCALES (x de i a j, y girado +90°):
 * - endForces = [Ni, Vi, Mi, Nj, Vj, Mj]: fuerzas que los nudos ejercen sobre la barra,
 *   positivas en +x, +y y antihorario.
 * - Cargas positivas hacia −y local y momentos aplicados positivos en sentido horario
 *   (la convención de las fórmulas de FEM).
 *
 * Salidas con la convención de resistencia de materiales:
 * - N > 0 tracción.
 * - V > 0 cuando en la cara izquierda del corte la fuerza apunta hacia +y.
 * - M > 0 cuando tracciona la fibra inferior (−y local), es decir, "sonriente".
 * Con esto M(0) = −Mi, M(L) = Mj, V(0) = Vi, V(L) = −Vj.
 */

export type LocalLoadType = "point" | "uniform" | "partial" | "moment";

export interface ILocalLoad {
  type: LocalLoadType;
  value: number;
  a?: number;
  b?: number;
}

export interface IMemberDiagramInput {
  length: number;
  endForces: number[];
  loads: ILocalLoad[];
}

export interface IInternalForces {
  N: number;
  V: number;
  M: number;
}

/** Extremos del tramo cargado, recortados a la barra. */
function span(load: ILocalLoad, length: number): [number, number] {
  if (load.type === "uniform") return [0, length];
  const a = Math.max(0, Math.min(length, load.a ?? 0));
  const b = Math.max(0, Math.min(length, load.b ?? length));
  return a <= b ? [a, b] : [b, a];
}

/**
 * Fuerzas internas en la sección x. `side` decide qué valor tomar justo en una carga
 * concentrada: "left" la excluye (límite por la izquierda) y "right" la incluye.
 */
export function internalForcesAt(
  input: IMemberDiagramInput,
  x: number,
  side: "left" | "right" = "right",
): IInternalForces {
  const [Ni, Vi, Mi] = input.endForces;
  const L = input.length;
  let V = Vi;
  let M = -Mi + Vi * x;
  const includes = (a: number) => (side === "right" ? a <= x : a < x);

  for (const load of input.loads) {
    if (!Number.isFinite(load.value) || load.value === 0) continue;
    if (load.type === "point") {
      const a = Math.max(0, Math.min(L, load.a ?? 0));
      if (includes(a)) {
        V -= load.value;
        M -= load.value * (x - a);
      }
    } else if (load.type === "moment") {
      const a = Math.max(0, Math.min(L, load.a ?? 0));
      if (includes(a)) M += load.value;
    } else {
      const [a, b] = span(load, L);
      const covered = Math.max(0, Math.min(x, b) - a);
      if (covered > 0) {
        const resultant = load.value * covered;
        const centroid = a + covered / 2;
        V -= resultant;
        M -= resultant * (x - centroid);
      }
    }
  }

  return { N: -Ni, V, M };
}

export interface IDiagramSample {
  x: number;
  N: number;
  V: number;
  M: number;
}

/** Puntos donde una curva puede tener quiebre o salto. */
export function breakpoints(input: IMemberDiagramInput): number[] {
  const L = input.length;
  const points = new Set<number>([0, L]);
  for (const load of input.loads) {
    if (load.type === "uniform") continue;
    if (load.type === "partial") {
      const [a, b] = span(load, L);
      points.add(a);
      points.add(b);
    } else {
      points.add(Math.max(0, Math.min(L, load.a ?? 0)));
    }
  }
  return Array.from(points).sort((p, q) => p - q);
}

/**
 * Muestrea la barra: puntos regulares más los quiebres. En cada carga concentrada se
 * agregan dos muestras (izquierda y derecha) para dibujar el salto vertical.
 */
export function sampleMember(input: IMemberDiagramInput, divisions = 40): IDiagramSample[] {
  const L = input.length;
  if (!(L > 0)) return [];
  const stations = new Set<number>();
  for (let k = 0; k <= divisions; k++) stations.add((L * k) / divisions);
  for (const p of breakpoints(input)) stations.add(p);
  const sorted = Array.from(stations).sort((p, q) => p - q);

  const jumps = new Set(
    input.loads
      .filter((l) => l.type === "point" || l.type === "moment")
      .map((l) => Math.max(0, Math.min(L, l.a ?? 0))),
  );

  const samples: IDiagramSample[] = [];
  for (const x of sorted) {
    if (jumps.has(x) && x > 0 && x < L) {
      samples.push({ x, ...internalForcesAt(input, x, "left") });
    }
    samples.push({ x, ...internalForcesAt(input, x, "right") });
  }
  return samples;
}

export type DiagramKind = "N" | "V" | "M";

export interface IExtreme {
  x: number;
  value: number;
}

/** Máximo y mínimo de un diagrama, incluido el vértice de las parábolas (V = 0). */
export function extremes(input: IMemberDiagramInput, kind: DiagramKind) {
  const samples = sampleMember(input, 200);
  let max: IExtreme = { x: 0, value: -Infinity };
  let min: IExtreme = { x: 0, value: Infinity };
  for (const s of samples) {
    const v = s[kind];
    if (v > max.value) max = { x: s.x, value: v };
    if (v < min.value) min = { x: s.x, value: v };
  }
  if (kind === "M") {
    // refina los extremos de M donde el cortante cambia de signo
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const b = samples[i];
      if (a.x !== b.x && a.V * b.V < 0) {
        const x = a.x + ((b.x - a.x) * a.V) / (a.V - b.V);
        const value = internalForcesAt(input, x).M;
        if (value > max.value) max = { x, value };
        if (value < min.value) min = { x, value };
      }
    }
  }
  return { max, min };
}

/**
 * Deformada transversal v(x) y axial u(x) en ejes locales.
 * localDisp = [ui, vi, θi, uj, vj, θj] en ejes locales. Se integra M/EI desde i
 * (v'' = M/EI) y se corrige la pequeña deriva numérica para llegar exactamente a vj.
 */
export function deflectedShape(
  input: IMemberDiagramInput & { EI: number; localDisp: number[] },
  divisions = 60,
) {
  const L = input.length;
  const [ui, vi, thi, uj, vj] = input.localDisp;
  const xs = Array.from(new Set([...Array.from({ length: divisions + 1 }, (_, k) => (L * k) / divisions), ...breakpoints(input)])).sort(
    (p, q) => p - q,
  );
  const EI = input.EI;
  const curvature = xs.map((x) => (EI > 0 ? internalForcesAt(input, x).M / EI : 0));
  const slope = [thi];
  const v = [vi];
  for (let k = 1; k < xs.length; k++) {
    const h = xs[k] - xs[k - 1];
    slope.push(slope[k - 1] + ((curvature[k - 1] + curvature[k]) / 2) * h);
    // integra la pendiente con su variación lineal dentro del paso
    v.push(v[k - 1] + h * slope[k - 1] + (h * h * (2 * curvature[k - 1] + curvature[k])) / 6);
  }
  const drift = v[v.length - 1] - vj;
  return xs.map((x, k) => ({
    x,
    u: ui + ((uj - ui) * x) / L,
    v: v[k] - (drift * x) / L,
  }));
}

/** Pasa desplazamientos globales [ux, uy, rz] de los dos extremos a ejes locales (T·u). */
export function globalToLocalDisplacements(globalDisp: number[], cos: number, sin: number) {
  const [uxi, uyi, rzi, uxj, uyj, rzj] = globalDisp;
  return [
    cos * uxi + sin * uyi,
    -sin * uxi + cos * uyi,
    rzi,
    cos * uxj + sin * uyj,
    -sin * uxj + cos * uyj,
    rzj,
  ];
}
