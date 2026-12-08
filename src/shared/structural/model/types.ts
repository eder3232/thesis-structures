/**
 * Modelo estructural común a los programas 2D (armaduras y pórticos).
 *
 * Cada programa guarda sus datos a su manera (tablas, nombres, cargas por categoría);
 * un adaptador por programa traduce esos datos a esta "vista" para que el visor,
 * el editor gráfico y los resultados se escriban una sola vez.
 *
 * Coordenadas en el plano (x, y) con y hacia arriba. Los miembros se refieren a los
 * nudos por `id`, nunca por nombre.
 */

export type DofPerNode = 2 | 3;

export interface IRestraints {
  x: boolean;
  y: boolean;
  /** Giro: solo aplica a pórticos. */
  z: boolean;
}

export interface ISNode {
  id: string;
  name: string;
  x: number;
  y: number;
  restraints: IRestraints;
}

export interface ISMember {
  id: string;
  name: string;
  from: string;
  to: string;
  E: number;
  A: number;
  /** Inercia: solo aplica a pórticos. */
  I: number;
}

/** Fuerza en un nudo, en ejes globales, para una categoría de carga. */
export interface ISNodeLoad {
  nodeId: string;
  category: string;
  fx: number;
  fy: number;
  mz: number;
}

export type MemberLoadType = "point" | "uniform" | "partial" | "moment";

/**
 * Carga en una barra, en ejes LOCALES. Las fuerzas son positivas hacia −y local
 * (hacia abajo en una viga dibujada de izquierda a derecha) y el momento es
 * positivo en sentido horario: la misma convención que las fórmulas de FEM.
 */
export interface ISMemberLoad {
  memberId: string;
  category: string;
  type: MemberLoadType;
  value: number;
  /** Posición (puntual/momento) o inicio (parcial), medida desde el nudo i. */
  a?: number;
  /** Fin de la carga parcial, medido desde el nudo i. */
  b?: number;
}

export interface ILoadCategory {
  id: string;
  label: string;
  color: string;
  /** Componentes de carga en nudos que admite (por defecto, todas las del tipo de estructura). */
  nodeComponents?: ("fx" | "fy" | "mz")[];
  /** Si admite cargas en barras (por defecto sí en pórticos y no en armaduras). */
  memberLoads?: boolean;
}

export function nodeComponentsOf(category: ILoadCategory, dofPerNode: DofPerNode) {
  return category.nodeComponents ?? (dofPerNode === 3 ? (["fx", "fy", "mz"] as const) : (["fx", "fy"] as const));
}

export function acceptsMemberLoads(category: ILoadCategory, dofPerNode: DofPerNode) {
  return category.memberLoads ?? dofPerNode === 3;
}

export interface ISModel {
  dofPerNode: DofPerNode;
  nodes: ISNode[];
  members: ISMember[];
  nodeLoads: ISNodeLoad[];
  memberLoads: ISMemberLoad[];
  categories: ILoadCategory[];
}

export type SupportKind = "free" | "fixed" | "pinned" | "rollerX" | "rollerY" | "other";

/** Clasifica las restricciones de un nudo para dibujar el apoyo. */
export function supportKind(r: IRestraints, dofPerNode: DofPerNode): SupportKind {
  const rotation = dofPerNode === 3 ? r.z : false;
  if (!r.x && !r.y && !rotation) return "free";
  if (rotation) return r.x && r.y ? "fixed" : "other";
  if (r.x && r.y) return "pinned";
  return r.y ? "rollerY" : "rollerX";
}

export const supportPresets: Record<
  Exclude<SupportKind, "other">,
  { label: string; restraints: IRestraints }
> = {
  free: { label: "Libre", restraints: { x: false, y: false, z: false } },
  fixed: { label: "Empotrado", restraints: { x: true, y: true, z: true } },
  pinned: { label: "Articulado", restraints: { x: true, y: true, z: false } },
  rollerY: { label: "Rodillo (apoya en y)", restraints: { x: false, y: true, z: false } },
  rollerX: { label: "Rodillo (apoya en x)", restraints: { x: true, y: false, z: false } },
};

/** Acciones que el editor gráfico pide a un programa. Cada adaptador las aplica a su store. */
export type ModelAction =
  | { type: "addNode"; x: number; y: number; id?: string }
  | { type: "moveNode"; id: string; x: number; y: number }
  | { type: "updateNode"; id: string; name?: string }
  | { type: "deleteNode"; id: string }
  | { type: "setRestraints"; id: string; restraints: IRestraints }
  | { type: "setNodeLoad"; id: string; category: string; fx: number; fy: number; mz: number }
  | { type: "addMember"; from: string; to: string; id?: string }
  | { type: "updateMember"; id: string; name?: string; E?: number; A?: number; I?: number }
  | { type: "updateMembers"; ids: string[]; E?: number; A?: number; I?: number }
  | { type: "deleteMember"; id: string }
  | { type: "setMemberLoads"; id: string; category: string; loads: Omit<ISMemberLoad, "memberId" | "category">[] }
  | { type: "replaceModel"; model: IGeneratedModel };

/** Modelo producido por un generador (pórtico, armadura) o importado. */
export interface IGeneratedModel {
  nodes: { id: string; name: string; x: number; y: number; restraints: IRestraints }[];
  members: { id: string; name: string; from: string; to: string }[];
}
