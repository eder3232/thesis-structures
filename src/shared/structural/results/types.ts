import type { ILocalLoad } from "../diagrams/diagrams";

/** Resultado de un caso o combinación de carga, ya traducido a ids del modelo común. */
export interface ICaseResults {
  /** Desplazamientos globales de cada nudo. */
  displacements: Record<string, { ux: number; uy: number; rz: number }>;
  /** Reacciones globales; solo en los GDL restringidos (el resto vale 0). */
  reactions: Record<string, { fx: number; fy: number; mz: number; restrained: { x: boolean; y: boolean; z: boolean } }>;
  members: Record<string, IMemberResults>;
}

export interface IMemberResults {
  length: number;
  cos: number;
  sin: number;
  /** [Ni, Vi, Mi, Nj, Vj, Mj] en ejes locales. */
  endForces: number[];
  /** Cargas de la barra en ejes locales, ya multiplicadas por los factores del caso. */
  loads: ILocalLoad[];
  EI: number;
  /** [ui, vi, θi, uj, vj, θj] en ejes locales. */
  localDisp: number[];
}

export interface IResultCase {
  id: string;
  label: string;
  /** Descripción corta, por ejemplo "1.4D + 1.7L". */
  detail?: string;
}

export interface ISResults {
  status: "ok" | "invalid" | "unstable";
  message?: string;
  dofPerNode: 2 | 3;
  cases: IResultCase[];
  byCase: Record<string, ICaseResults>;
}

export const emptyResults = (dofPerNode: 2 | 3, message?: string): ISResults => ({
  status: "invalid",
  message,
  dofPerNode,
  cases: [],
  byCase: {},
});
