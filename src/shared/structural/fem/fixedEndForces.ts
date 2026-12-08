/**
 * Fuerzas de empotramiento perfecto (FEM) de una barra biempotrada, en ejes LOCALES.
 *
 * Convenciones (las mismas que ya usaban los programas de pórticos):
 * - Eje x local de i hacia j, eje y local girado +90° (antihorario), z = giro antihorario.
 * - Cargas P, q, w positivas en sentido −y local (hacia abajo en una viga de izquierda a derecha).
 * - Momento aplicado m positivo en sentido horario.
 * - El resultado son las fuerzas que los empotramientos ejercen sobre la barra
 *   (tipo reacción): para una carga uniforme, femIY = femJY = qL/2 y femIZ = −femJZ = qL²/12.
 */

export interface IFixedEndForces {
  femIX: number;
  femIY: number;
  femIZ: number;
  femJX: number;
  femJY: number;
  femJZ: number;
}

export const zeroFixedEndForces: IFixedEndForces = Object.freeze({
  femIX: 0,
  femIY: 0,
  femIZ: 0,
  femJX: 0,
  femJY: 0,
  femJZ: 0,
});

const isValidLength = (length: number) => Number.isFinite(length) && length > 0;

/** Carga puntual P a una distancia a del nudo i. */
export function femPointLoad(p: number, a: number, length: number): IFixedEndForces {
  if (!isValidLength(length)) return { ...zeroFixedEndForces };
  const L = length;
  const b = L - a;
  return {
    femIX: 0,
    femIY: ((p * b ** 2) / L ** 3) * (L + 2 * a),
    femIZ: (p * a * b ** 2) / L ** 2,
    femJX: 0,
    femJY: ((p * a ** 2) / L ** 3) * (L + 2 * b),
    femJZ: -(p * a ** 2 * b) / L ** 2,
  };
}

/** Carga uniformemente distribuida q en toda la barra. */
export function femUniformLoad(q: number, length: number): IFixedEndForces {
  if (!isValidLength(length)) return { ...zeroFixedEndForces };
  const L = length;
  return {
    femIX: 0,
    femIY: (q * L) / 2,
    femIZ: (q * L ** 2) / 12,
    femJX: 0,
    femJY: (q * L) / 2,
    femJZ: -(q * L ** 2) / 12,
  };
}

/** Carga uniforme w entre las distancias a (inicio) y b (fin) medidas desde el nudo i. */
export function femPartialUniformLoad(
  w: number,
  a: number,
  b: number,
  length: number,
): IFixedEndForces {
  if (!isValidLength(length)) return { ...zeroFixedEndForces };
  const L = length;
  return {
    femIX: 0,
    femIY:
      (w *
        (-(a ** 4) +
          2 * a ** 3 * L -
          2 * a * L ** 3 +
          b ** 4 -
          2 * b ** 3 * L +
          2 * b * L ** 3)) /
      (2 * L ** 3),
    femIZ:
      (w / L ** 2) *
      ((L ** 2 / 2) * (b ** 2 - a ** 2) -
        ((2 * L) / 3) * (b ** 3 - a ** 3) +
        (b ** 4 - a ** 4) / 4),
    femJX: 0,
    femJY: (w * (a ** 4 - 2 * a ** 3 * L - b ** 3 * (b - 2 * L))) / (2 * L ** 3),
    femJZ:
      -(w / L ** 2) * ((L / 3) * (b ** 3 - a ** 3) - (b ** 4 - a ** 4) / 4),
  };
}

/**
 * Momento concentrado m (horario positivo) a una distancia a del nudo i.
 * Corrige la fórmula anterior de femJZ, que usaba b en lugar de a y no cumplía el equilibrio.
 */
export function femMomentLoad(m: number, a: number, length: number): IFixedEndForces {
  if (!isValidLength(length)) return { ...zeroFixedEndForces };
  const L = length;
  const b = L - a;
  return {
    femIX: 0,
    femIY: (-6 * m * a * b) / L ** 3,
    femIZ: ((m * b) / L) * ((3 * b) / L - 2),
    femJX: 0,
    femJY: (6 * m * a * b) / L ** 3,
    femJZ: ((m * a) / L) * ((3 * a) / L - 2),
  };
}

export function addFixedEndForces(
  a: IFixedEndForces,
  b: IFixedEndForces,
): IFixedEndForces {
  return {
    femIX: a.femIX + b.femIX,
    femIY: a.femIY + b.femIY,
    femIZ: a.femIZ + b.femIZ,
    femJX: a.femJX + b.femJX,
    femJY: a.femJY + b.femJY,
    femJZ: a.femJZ + b.femJZ,
  };
}

export function sumFixedEndForces(list: IFixedEndForces[]): IFixedEndForces {
  return list.reduce(addFixedEndForces, { ...zeroFixedEndForces });
}

export function scaleFixedEndForces(
  fem: IFixedEndForces,
  factor: number,
): IFixedEndForces {
  return {
    femIX: fem.femIX * factor,
    femIY: fem.femIY * factor,
    femIZ: fem.femIZ * factor,
    femJX: fem.femJX * factor,
    femJY: fem.femJY * factor,
    femJZ: fem.femJZ * factor,
  };
}

/**
 * Pasa un vector de fuerzas de extremo de ejes locales a globales (f_global = Tᵀ · f_local)
 * para una barra con cos y sin de su ángulo respecto al eje X global.
 */
export function localEndForcesToGlobal(
  fem: { i: { x: number; y: number; z: number }; j: { x: number; y: number; z: number } },
  cos: number,
  sin: number,
) {
  const rotate = (v: { x: number; y: number; z: number }) => ({
    x: cos * v.x - sin * v.y,
    y: sin * v.x + cos * v.y,
    z: v.z,
  });
  return { i: rotate(fem.i), j: rotate(fem.j) };
}
