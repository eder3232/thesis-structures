import { v4 as uuidv4 } from "uuid";

import { IGeneratedModel, IRestraints } from "../model/types";

const free: IRestraints = { x: false, y: false, z: false };
const fixed: IRestraints = { x: true, y: true, z: true };
const pinned: IRestraints = { x: true, y: true, z: false };
const roller: IRestraints = { x: false, y: true, z: false };

class Builder {
  nodes: IGeneratedModel["nodes"] = [];
  members: IGeneratedModel["members"] = [];
  node(x: number, y: number, restraints: IRestraints = free) {
    const id = uuidv4();
    this.nodes.push({ id, name: `v${this.nodes.length + 1}`, x: clean(x), y: clean(y), restraints: { ...restraints } });
    return id;
  }
  member(from: string, to: string) {
    this.members.push({ id: uuidv4(), name: `e${this.members.length + 1}`, from, to });
  }
  done(): IGeneratedModel {
    return { nodes: this.nodes, members: this.members };
  }
}

const clean = (v: number) => Number(v.toPrecision(12));

export interface IPortalOptions {
  bays: number;
  stories: number;
  bayWidth: number;
  storyHeight: number;
  base: "fixed" | "pinned";
}

/** Pórtico de `bays` vanos por `stories` pisos, con la base empotrada o articulada. */
export function portalFrame({ bays, stories, bayWidth, storyHeight, base }: IPortalOptions): IGeneratedModel {
  const b = new Builder();
  const grid: string[][] = [];
  for (let level = 0; level <= stories; level++) {
    grid.push([]);
    for (let col = 0; col <= bays; col++) {
      grid[level].push(b.node(col * bayWidth, level * storyHeight, level === 0 ? (base === "fixed" ? fixed : pinned) : free));
    }
  }
  for (let level = 1; level <= stories; level++) {
    for (let col = 0; col <= bays; col++) b.member(grid[level - 1][col], grid[level][col]);
    for (let col = 0; col < bays; col++) b.member(grid[level][col], grid[level][col + 1]);
  }
  return b.done();
}

export type TrussType = "pratt" | "howe" | "warren";

export interface ITrussOptions {
  type: TrussType;
  /** Número de paneles (en Pratt y Howe se redondea a un número par). */
  panels: number;
  panelWidth: number;
  height: number;
}

/**
 * Armaduras de cuerdas paralelas apoyadas en un extremo articulado y un rodillo.
 * Pratt: diagonales que bajan hacia el centro (trabajan a tracción con cargas de gravedad).
 * Howe: diagonales que suben hacia el centro. Warren: triángulos alternados sin montantes.
 */
export function truss({ type, panels, panelWidth: d, height: h }: ITrussOptions): IGeneratedModel {
  const b = new Builder();
  if (type === "warren") {
    const n = Math.max(1, Math.round(panels));
    const bottom = Array.from({ length: n + 1 }, (_, i) => b.node(i * d, 0, i === 0 ? pinned : i === n ? roller : free));
    const top = Array.from({ length: n }, (_, i) => b.node((i + 0.5) * d, h));
    for (let i = 0; i < n; i++) b.member(bottom[i], bottom[i + 1]);
    for (let i = 0; i < n - 1; i++) b.member(top[i], top[i + 1]);
    for (let i = 0; i < n; i++) {
      b.member(bottom[i], top[i]);
      b.member(top[i], bottom[i + 1]);
    }
    return b.done();
  }

  const n = Math.max(2, 2 * Math.round(panels / 2));
  const bottom = Array.from({ length: n + 1 }, (_, i) => b.node(i * d, 0, i === 0 ? pinned : i === n ? roller : free));
  // nudos superiores 1..n-1 (los extremos tienen montante inclinado)
  const top: string[] = [];
  for (let i = 1; i < n; i++) top[i] = b.node(i * d, h);
  for (let i = 0; i < n; i++) b.member(bottom[i], bottom[i + 1]);
  for (let i = 1; i < n - 1; i++) b.member(top[i], top[i + 1]);
  for (let i = 1; i < n; i++) b.member(bottom[i], top[i]);
  b.member(bottom[0], top[1]);
  b.member(top[n - 1], bottom[n]);
  const half = n / 2;
  for (let i = 1; i < n - 1; i++) {
    const leftHalf = i < half;
    const pratt = type === "pratt";
    // Pratt: arriba en i, abajo en i+1 (mitad izquierda); Howe al revés
    if (leftHalf === pratt) b.member(top[i], bottom[i + 1]);
    else b.member(bottom[i], top[i + 1]);
  }
  return b.done();
}
