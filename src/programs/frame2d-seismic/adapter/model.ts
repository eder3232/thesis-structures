import { atom } from "jotai";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";

import {
  ISMemberLoad,
  ISModel,
  ISNodeLoad,
  ModelAction,
} from "@/shared/structural/model/types";
import { nextFreeName } from "@/shared/structural/model/geometry";
import { IProgramAdapter } from "@/shared/structural/model/adapter";
import {
  femMomentLoad,
  femPartialUniformLoad,
  femPointLoad,
  femUniformLoad,
} from "@/shared/structural/fem/fixedEndForces";

import { atomVertices, atomGetVertices, atomSetVerticesResetDofs } from "../store/vertices";
import { atomEdges, atomGetEdges } from "../store/edges";
import { atomGetAreRestrictedOnTop } from "../store/areRestrictedsOnTop";
import { IInputReactVertices } from "../interfaces/vertices";
import { IInputReactEdges } from "../interfaces/edges";
import { ILoads } from "../interfaces/loadTypes";
import { ILoadCategoriesTypes, loadCategoriesObject } from "../interfaces/loadCategories";
import { createInitialValuesAxisDOF } from "../interfaces/axis";

export const SEISMIC_CATEGORY = "seismic";

export const seismicCategories = [
  { id: "dead", label: "Muerta (D)", color: loadCategoriesObject.dead.colorLight },
  { id: "live", label: "Viva (L)", color: loadCategoriesObject.live.colorLight },
  // el sismo es una fuerza horizontal en los nudos (seismicForce)
  { id: SEISMIC_CATEGORY, label: "Sismo (S)", color: "#e11d48", nodeComponents: ["fx" as const], memberLoads: false },
];

const emptyLoads = (): ILoads => ({
  point: [],
  distributedUniformly: [],
  distributedIntermediate: [],
  moment: [],
  custom: [],
});

/** Convierte las cargas de barra de una categoría al formato común. */
export function loadsToGeneric(memberId: string, category: string, loads: ILoads): ISMemberLoad[] {
  return [
    ...loads.point.map((l) => ({ memberId, category, type: "point" as const, value: l.load, a: l.position })),
    ...loads.distributedUniformly.map((l) => ({ memberId, category, type: "uniform" as const, value: l.load })),
    ...loads.distributedIntermediate.map((l) => ({
      memberId,
      category,
      type: "partial" as const,
      value: l.load,
      a: l.start,
      b: l.end,
    })),
    ...loads.moment.map((l) => ({ memberId, category, type: "moment" as const, value: l.load, a: l.position })),
  ];
}

function lengthBetween(vertices: IInputReactVertices[], from: string, to: string) {
  const a = vertices.find((v) => v.name === from);
  const b = vertices.find((v) => v.name === to);
  if (!a || !b) return 0;
  return Math.hypot(b.coordinateX - a.coordinateX, b.coordinateY - a.coordinateY);
}

/** Vista común (ISModel) de los datos de Pórticos 2D Plus. */
export const atomModelView = atom<ISModel>((get) => {
  const vertices = get(atomGetVertices);
  const edges = get(atomGetEdges);
  const idByName = new Map(vertices.map((v) => [v.name, v.id]));

  const nodeLoads: ISNodeLoad[] = [];
  for (const v of vertices) {
    for (const c of ["dead", "live"] as const) {
      const f = v.forces[c];
      if (f.x !== 0 || f.y !== 0 || f.z !== 0) {
        nodeLoads.push({ nodeId: v.id, category: c, fx: f.x, fy: f.y, mz: f.z });
      }
    }
    if (v.seismicForce) {
      nodeLoads.push({ nodeId: v.id, category: SEISMIC_CATEGORY, fx: v.seismicForce, fy: 0, mz: 0 });
    }
  }

  return {
    dofPerNode: 3,
    nodes: vertices.map((v) => ({
      id: v.id,
      name: v.name,
      x: v.coordinateX,
      y: v.coordinateY,
      restraints: { ...v.isRestricted },
    })),
    members: edges
      .filter((e) => idByName.has(e.from) && idByName.has(e.to))
      .map((e) => ({
        id: e.id,
        name: e.name,
        from: idByName.get(e.from)!,
        to: idByName.get(e.to)!,
        E: e.elasticity,
        A: e.area,
        I: e.inertia,
      })),
    nodeLoads,
    memberLoads: edges.flatMap((e) => [
      ...loadsToGeneric(e.id, "dead", e.fem.dead),
      ...loadsToGeneric(e.id, "live", e.fem.live),
    ]),
    categories: seismicCategories,
  };
});

function genericToLoads(
  loads: Omit<ISMemberLoad, "memberId" | "category">[],
  length: number,
  keepCustom: ILoads["custom"],
): ILoads {
  const out = emptyLoads();
  out.custom = keepCustom;
  for (const l of loads) {
    if (l.type === "point") {
      const a = l.a ?? 0;
      out.point.push({ load: l.value, position: a, FEM: femPointLoad(l.value, a, length) });
    } else if (l.type === "uniform") {
      out.distributedUniformly.push({ load: l.value, FEM: femUniformLoad(l.value, length) });
    } else if (l.type === "partial") {
      const a = l.a ?? 0;
      const b = l.b ?? length;
      out.distributedIntermediate.push({
        load: l.value,
        start: a,
        end: b,
        FEM: femPartialUniformLoad(l.value, a, b, length),
      });
    } else {
      const a = l.a ?? 0;
      out.moment.push({ load: l.value, position: a, FEM: femMomentLoad(l.value, a, length) });
    }
  }
  return out;
}

function newVertex(name: string, x: number, y: number, id = uuidv4()): IInputReactVertices {
  return {
    id,
    name,
    coordinateX: x,
    coordinateY: y,
    forces: { dead: { x: 0, y: 0, z: 0 }, live: { x: 0, y: 0, z: 0 } },
    seismicForce: 0,
    displacements: createInitialValuesAxisDOF(0),
    isRestricted: createInitialValuesAxisDOF(false),
    springs: createInitialValuesAxisDOF(0),
    userDOF: createInitialValuesAxisDOF(0),
  };
}

function newEdge(
  name: string,
  from: string,
  to: string,
  props: Pick<IInputReactEdges, "area" | "elasticity" | "inertia">,
  id = uuidv4(),
): IInputReactEdges {
  return { id, name, from, to, ...props, fem: { dead: emptyLoads(), live: emptyLoads() } };
}

/** Aplica una acción del editor gráfico a los datos del programa. */
export const atomModelAction = atom(null, (get, set, action: ModelAction) => {
  const vertices = get(atomVertices);
  const edges = get(atomEdges);
  const byId = (id: string) => vertices.find((v) => v.id === id);
  const resetDofs = () =>
    set(atomSetVerticesResetDofs, { areRestrictedOnTop: get(atomGetAreRestrictedOnTop) });

  switch (action.type) {
    case "addNode": {
      const id = action.id ?? uuidv4();
      const name = nextFreeName("v", vertices.map((v) => v.name));
      set(atomVertices, [...vertices, newVertex(name, action.x, action.y, id)]);
      resetDofs();
      return id;
    }
    case "moveNode": {
      set(
        atomVertices,
        produce(vertices, (d) => {
          const v = d.find((x) => x.id === action.id);
          if (v) {
            v.coordinateX = action.x;
            v.coordinateY = action.y;
          }
        }),
      );
      return;
    }
    case "updateNode": {
      const v = byId(action.id);
      const name = action.name?.trim();
      if (!v || !name || name === v.name) return;
      // no se permite un nombre repetido: las barras se unen a los nudos por nombre
      if (vertices.some((x) => x.name === name)) return;
      const oldName = v.name;
      set(atomVertices, produce(vertices, (d) => void (d.find((x) => x.id === action.id)!.name = name)));
      set(
        atomEdges,
        produce(edges, (d) => {
          for (const e of d) {
            if (e.from === oldName) e.from = name;
            if (e.to === oldName) e.to = name;
          }
        }),
      );
      return;
    }
    case "deleteNode": {
      const v = byId(action.id);
      if (!v) return;
      set(atomVertices, vertices.filter((x) => x.id !== action.id));
      set(atomEdges, edges.filter((e) => e.from !== v.name && e.to !== v.name));
      resetDofs();
      return;
    }
    case "setRestraints": {
      set(
        atomVertices,
        produce(vertices, (d) => {
          const v = d.find((x) => x.id === action.id);
          if (!v) return;
          for (const axis of ["x", "y", "z"] as const) {
            const now = action.restraints[axis];
            if (now && !v.isRestricted[axis]) {
              v.forces.dead[axis] = 0;
              v.forces.live[axis] = 0;
              v.springs[axis] = 0;
              if (axis === "x") v.seismicForce = 0;
            }
            if (!now && v.isRestricted[axis]) v.displacements[axis] = 0;
            v.isRestricted[axis] = now;
          }
        }),
      );
      resetDofs();
      return;
    }
    case "setNodeLoad": {
      set(
        atomVertices,
        produce(vertices, (d) => {
          const v = d.find((x) => x.id === action.id);
          if (!v) return;
          if (action.category === SEISMIC_CATEGORY) {
            v.seismicForce = v.isRestricted.x ? 0 : action.fx;
            return;
          }
          const c = action.category as ILoadCategoriesTypes;
          v.forces[c] = {
            x: v.isRestricted.x ? 0 : action.fx,
            y: v.isRestricted.y ? 0 : action.fy,
            z: v.isRestricted.z ? 0 : action.mz,
          };
        }),
      );
      return;
    }
    case "addMember": {
      const from = byId(action.from);
      const to = byId(action.to);
      if (!from || !to || from.id === to.id) return;
      const exists = edges.some(
        (e) =>
          (e.from === from.name && e.to === to.name) || (e.from === to.name && e.to === from.name),
      );
      if (exists) return;
      const last = edges.at(-1);
      const props = last
        ? { area: last.area, elasticity: last.elasticity, inertia: last.inertia }
        : { area: 0.09, elasticity: 2.17e7, inertia: 0.000675 };
      const id = action.id ?? uuidv4();
      const name = nextFreeName("e", edges.map((e) => e.name));
      set(atomEdges, [...edges, newEdge(name, from.name, to.name, props, id)]);
      return id;
    }
    case "updateMember":
    case "updateMembers": {
      const ids = action.type === "updateMember" ? [action.id] : action.ids;
      set(
        atomEdges,
        produce(edges, (d) => {
          for (const e of d) {
            if (!ids.includes(e.id)) continue;
            if (action.type === "updateMember" && action.name?.trim()) {
              const name = action.name.trim();
              if (!edges.some((x) => x.name === name && x.id !== e.id)) e.name = name;
            }
            if (action.E !== undefined) e.elasticity = action.E;
            if (action.A !== undefined) e.area = action.A;
            if (action.I !== undefined) e.inertia = action.I;
          }
        }),
      );
      return;
    }
    case "deleteMember": {
      set(atomEdges, edges.filter((e) => e.id !== action.id));
      return;
    }
    case "setMemberLoads": {
      if (action.category !== "dead" && action.category !== "live") return;
      const c = action.category;
      set(
        atomEdges,
        produce(edges, (d) => {
          const e = d.find((x) => x.id === action.id);
          if (!e) return;
          const length = lengthBetween(vertices, e.from, e.to);
          e.fem[c] = genericToLoads(action.loads, length, e.fem[c].custom);
        }),
      );
      return;
    }
    case "replaceModel": {
      const last = edges.at(-1);
      const props = last
        ? { area: last.area, elasticity: last.elasticity, inertia: last.inertia }
        : { area: 0.09, elasticity: 2.17e7, inertia: 0.000675 };
      const nameById = new Map(action.model.nodes.map((n) => [n.id, n.name]));
      set(
        atomVertices,
        action.model.nodes.map((n) => {
          const v = newVertex(n.name, n.x, n.y, n.id);
          v.isRestricted = { ...n.restraints };
          return v;
        }),
      );
      set(
        atomEdges,
        action.model.members.map((m) =>
          newEdge(m.name, nameById.get(m.from) ?? "", nameById.get(m.to) ?? "", props, m.id),
        ),
      );
      resetDofs();
      return;
    }
  }
});

/** Estado completo del programa para deshacer/rehacer y guardar en archivo. */
export const atomModelSnapshot = atom(
  (get) => ({ vertices: get(atomVertices), edges: get(atomEdges) }),
  (_get, set, snapshot: { vertices: IInputReactVertices[]; edges: IInputReactEdges[] }) => {
    set(atomVertices, snapshot.vertices);
    set(atomEdges, snapshot.edges);
  },
);

export type SeismicSnapshot = { vertices: IInputReactVertices[]; edges: IInputReactEdges[] };

export const seismicAdapter: IProgramAdapter<SeismicSnapshot> = {
  key: "porticos-2d-plus",
  title: "Pórticos 2D Plus",
  modelAtom: atomModelView,
  actionAtom: atomModelAction,
  snapshotAtom: atomModelSnapshot,
  isSnapshot: (value): value is SeismicSnapshot =>
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as SeismicSnapshot).vertices) &&
    Array.isArray((value as SeismicSnapshot).edges) &&
    (value as SeismicSnapshot).vertices.every((v) => typeof v?.forces === "object") &&
    (value as SeismicSnapshot).edges.every((e) => typeof e?.fem === "object"),
};
