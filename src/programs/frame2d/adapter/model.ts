import { atom } from "jotai";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";

import { ISMemberLoad, ISModel, ModelAction } from "@/shared/structural/model/types";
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
import { atomFEM, atomGetFEM, FEMzero, IInputReactFEM } from "../store/fem/fem";
import { atomGetAreRestrictedOnTop } from "../store/areRestrictedsOnTop";
import { IInputReactVertices } from "../interfaces/vertices";
import { IInputReactEdges } from "../interfaces/edges";

/** Pórticos 2D tiene un solo caso de carga. */
export const LOAD_CATEGORY = "loads";
export const frameCategories = [{ id: LOAD_CATEGORY, label: "Cargas", color: "#e11d48" }];

const emptyFEMRow = (): IInputReactFEM => ({
  areUserInputCustomFEM: false,
  loads: { point: [], distributed: [], distributedIntermediate: [], moment: [] },
  customFEM: { ...FEMzero },
});

export function femRowToGeneric(memberId: string, row: IInputReactFEM | undefined): ISMemberLoad[] {
  if (!row || row.areUserInputCustomFEM) return [];
  const category = LOAD_CATEGORY;
  return [
    ...row.loads.point.map((l) => ({ memberId, category, type: "point" as const, value: l.load, a: l.position })),
    ...row.loads.distributed.map((l) => ({ memberId, category, type: "uniform" as const, value: l.load })),
    ...row.loads.distributedIntermediate.map((l) => ({
      memberId,
      category,
      type: "partial" as const,
      value: l.load,
      a: l.start,
      b: l.end,
    })),
    ...row.loads.moment.map((l) => ({ memberId, category, type: "moment" as const, value: l.load, a: l.position })),
  ];
}

export const atomModelView = atom<ISModel>((get) => {
  const vertices = get(atomGetVertices);
  const edges = get(atomGetEdges);
  const fem = get(atomGetFEM);
  const idByName = new Map(vertices.map((v) => [v.name, v.id]));

  return {
    dofPerNode: 3,
    nodes: vertices.map((v) => ({
      id: v.id,
      name: v.name,
      x: v.coordinateX,
      y: v.coordinateY,
      restraints: { x: v.isRestrictedX, y: v.isRestrictedY, z: v.isRestrictedZ },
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
    nodeLoads: vertices
      .filter((v) => v.forceX !== 0 || v.forceY !== 0 || v.forceZ !== 0)
      .map((v) => ({ nodeId: v.id, category: LOAD_CATEGORY, fx: v.forceX, fy: v.forceY, mz: v.forceZ })),
    memberLoads: edges.flatMap((e, i) => femRowToGeneric(e.id, fem[i])),
    categories: frameCategories,
  };
});

function newVertex(name: string, x: number, y: number, id = uuidv4()): IInputReactVertices {
  return {
    id,
    name,
    coordinateX: x,
    coordinateY: y,
    forceX: 0,
    forceY: 0,
    forceZ: 0,
    displacementX: 0,
    displacementY: 0,
    displacementZ: 0,
    isRestrictedX: false,
    isRestrictedY: false,
    isRestrictedZ: false,
    springX: 0,
    springY: 0,
    springZ: 0,
    userDOFX: 0,
    userDOFY: 0,
    userDOFZ: 0,
  };
}

function newEdge(
  name: string,
  from: string,
  to: string,
  props: Pick<IInputReactEdges, "area" | "elasticity" | "inertia">,
  id = uuidv4(),
): IInputReactEdges {
  return {
    id,
    name,
    from,
    to,
    ...props,
    femIX: 0,
    femIY: 0,
    femIZ: 0,
    femJX: 0,
    femJY: 0,
    femJZ: 0,
  };
}

const AXES = [
  ["x", "X"],
  ["y", "Y"],
  ["z", "Z"],
] as const;

export const atomModelAction = atom(null, (get, set, action: ModelAction) => {
  const vertices = get(atomVertices);
  const edges = get(atomEdges);
  const fem = get(atomFEM);
  const byId = (id: string) => vertices.find((v) => v.id === id);
  const resetDofs = () =>
    set(atomSetVerticesResetDofs, { areRestrictedOnTop: get(atomGetAreRestrictedOnTop) });
  const defaultProps = () => {
    const last = edges.at(-1);
    return last
      ? { area: last.area, elasticity: last.elasticity, inertia: last.inertia }
      : { area: 0.09, elasticity: 2.17e7, inertia: 0.000675 };
  };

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
      if (!v || !name || name === v.name || vertices.some((x) => x.name === name)) return;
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
      const keep = edges.map((e) => e.from !== v.name && e.to !== v.name);
      set(atomVertices, vertices.filter((x) => x.id !== action.id));
      set(atomEdges, edges.filter((_, i) => keep[i]));
      set(atomFEM, fem.filter((_, i) => keep[i]));
      resetDofs();
      return;
    }
    case "setRestraints": {
      set(
        atomVertices,
        produce(vertices, (d) => {
          const v = d.find((x) => x.id === action.id);
          if (!v) return;
          for (const [axis, A] of AXES) {
            const now = action.restraints[axis];
            if (now && !v[`isRestricted${A}`]) {
              v[`force${A}`] = 0;
              v[`spring${A}`] = 0;
            }
            if (!now && v[`isRestricted${A}`]) v[`displacement${A}`] = 0;
            v[`isRestricted${A}`] = now;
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
          v.forceX = v.isRestrictedX ? 0 : action.fx;
          v.forceY = v.isRestrictedY ? 0 : action.fy;
          v.forceZ = v.isRestrictedZ ? 0 : action.mz;
        }),
      );
      return;
    }
    case "addMember": {
      const from = byId(action.from);
      const to = byId(action.to);
      if (!from || !to || from.id === to.id) return;
      if (
        edges.some(
          (e) =>
            (e.from === from.name && e.to === to.name) || (e.from === to.name && e.to === from.name),
        )
      )
        return;
      const id = action.id ?? uuidv4();
      const name = nextFreeName("e", edges.map((e) => e.name));
      set(atomEdges, [...edges, newEdge(name, from.name, to.name, defaultProps(), id)]);
      set(atomFEM, [...fem, emptyFEMRow()]);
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
      const index = edges.findIndex((e) => e.id === action.id);
      if (index < 0) return;
      set(atomEdges, edges.filter((_, i) => i !== index));
      set(atomFEM, fem.filter((_, i) => i !== index));
      return;
    }
    case "setMemberLoads": {
      const index = edges.findIndex((e) => e.id === action.id);
      if (index < 0) return;
      const e = edges[index];
      const a = vertices.find((v) => v.name === e.from);
      const b = vertices.find((v) => v.name === e.to);
      const length = a && b ? Math.hypot(b.coordinateX - a.coordinateX, b.coordinateY - a.coordinateY) : 0;
      const row = emptyFEMRow();
      for (const l of action.loads) {
        if (l.type === "point") {
          row.loads.point.push({ load: l.value, position: l.a ?? 0, FEM: femPointLoad(l.value, l.a ?? 0, length) });
        } else if (l.type === "uniform") {
          row.loads.distributed.push({ load: l.value, FEM: femUniformLoad(l.value, length) });
        } else if (l.type === "partial") {
          row.loads.distributedIntermediate.push({
            load: l.value,
            start: l.a ?? 0,
            end: l.b ?? length,
            FEM: femPartialUniformLoad(l.value, l.a ?? 0, l.b ?? length, length),
          });
        } else {
          row.loads.moment.push({ load: l.value, position: l.a ?? 0, FEM: femMomentLoad(l.value, l.a ?? 0, length) });
        }
      }
      set(atomFEM, produce(fem, (d) => void (d[index] = row)));
      return;
    }
    case "replaceModel": {
      const props = defaultProps();
      const nameById = new Map(action.model.nodes.map((n) => [n.id, n.name]));
      set(
        atomVertices,
        action.model.nodes.map((n) => {
          const v = newVertex(n.name, n.x, n.y, n.id);
          v.isRestrictedX = n.restraints.x;
          v.isRestrictedY = n.restraints.y;
          v.isRestrictedZ = n.restraints.z;
          return v;
        }),
      );
      set(
        atomEdges,
        action.model.members.map((m) =>
          newEdge(m.name, nameById.get(m.from) ?? "", nameById.get(m.to) ?? "", props, m.id),
        ),
      );
      set(atomFEM, action.model.members.map(() => emptyFEMRow()));
      resetDofs();
      return;
    }
  }
});

export const atomModelSnapshot = atom(
  (get) => ({ vertices: get(atomVertices), edges: get(atomEdges), fem: get(atomFEM) }),
  (
    _get,
    set,
    snapshot: { vertices: IInputReactVertices[]; edges: IInputReactEdges[]; fem: IInputReactFEM[] },
  ) => {
    set(atomVertices, snapshot.vertices);
    set(atomEdges, snapshot.edges);
    set(atomFEM, snapshot.fem);
  },
);

export type FrameSnapshot = {
  vertices: IInputReactVertices[];
  edges: IInputReactEdges[];
  fem: IInputReactFEM[];
};

export const frameAdapter: IProgramAdapter<FrameSnapshot> = {
  key: "porticos-2d",
  title: "Pórticos 2D",
  modelAtom: atomModelView,
  actionAtom: atomModelAction,
  snapshotAtom: atomModelSnapshot,
  isSnapshot: (value): value is FrameSnapshot =>
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as FrameSnapshot).vertices) &&
    Array.isArray((value as FrameSnapshot).edges) &&
    Array.isArray((value as FrameSnapshot).fem) &&
    (value as FrameSnapshot).fem.length === (value as FrameSnapshot).edges.length &&
    (value as FrameSnapshot).vertices.every((v) => "forceX" in v && "coordinateY" in v),
};
