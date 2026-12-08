import { memberGeometry, nodeMap } from "../model/geometry";
import { ISModel } from "../model/types";

export interface IModelIssue {
  severity: "error" | "warning";
  message: string;
  /** Elemento al que se refiere (se marca en rojo y se puede seleccionar). */
  target?: { kind: "node" | "member"; id: string };
}

/**
 * Problemas que se ven sin resolver la estructura: nudos sueltos o repetidos, barras
 * de longitud cero o duplicadas, y apoyos insuficientes. La inestabilidad que solo
 * aparece al resolver (kuu singular) la informa la pestaña Resultados.
 */
export function modelIssues(model: ISModel): IModelIssue[] {
  const issues: IModelIssue[] = [];
  const nodes = nodeMap(model);
  const connected = new Set<string>();
  const pairs = new Map<string, string>();

  for (const m of model.members) {
    connected.add(m.from);
    connected.add(m.to);
    const g = memberGeometry(m, nodes);
    if (!g) {
      issues.push({ severity: "error", message: `La barra ${m.name} tiene longitud cero o un nudo que no existe.`, target: { kind: "member", id: m.id } });
      continue;
    }
    const key = [m.from, m.to].sort().join("|");
    const other = pairs.get(key);
    if (other) {
      issues.push({ severity: "error", message: `Las barras ${other} y ${m.name} unen los mismos nudos.`, target: { kind: "member", id: m.id } });
    } else pairs.set(key, m.name);
    if (!(m.E > 0) || !(m.A > 0) || (model.dofPerNode === 3 && !(m.I > 0))) {
      issues.push({ severity: "error", message: `La barra ${m.name} necesita E, A${model.dofPerNode === 3 ? " e I" : ""} mayores que cero.`, target: { kind: "member", id: m.id } });
    }
  }

  for (const n of model.nodes) {
    if (!connected.has(n.id)) {
      issues.push({ severity: "warning", message: `El nudo ${n.name} no está unido a ninguna barra.`, target: { kind: "node", id: n.id } });
    }
  }

  const sorted = [...model.nodes].sort((a, b) => a.x - b.x || a.y - b.y);
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1];
    const b = sorted[i];
    if (Math.hypot(a.x - b.x, a.y - b.y) < 1e-9) {
      issues.push({ severity: "error", message: `Los nudos ${a.name} y ${b.name} están en el mismo lugar.`, target: { kind: "node", id: b.id } });
    }
  }

  if (model.nodes.length > 0) {
    const restraints = model.nodes.reduce(
      (acc, n) => acc + +n.restraints.x + +n.restraints.y + (model.dofPerNode === 3 ? +n.restraints.z : 0),
      0,
    );
    if (restraints < 3) {
      issues.push({ severity: "error", message: `La estructura necesita al menos 3 restricciones de apoyo (tiene ${restraints}).` });
    }
    if (model.dofPerNode === 2) {
      const balance = model.members.length + restraints - 2 * model.nodes.length;
      if (balance < 0) {
        issues.push({ severity: "error", message: `La armadura es un mecanismo: faltan ${-balance} barra(s) o restricción(es) (m + r < 2j).` });
      }
    }
  }
  return issues;
}
