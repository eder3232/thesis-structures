import { atom } from "jotai";
import { produce } from "immer";
import { v4 as uuidv4 } from "uuid";

import { ISModel, ModelAction } from "@/shared/structural/model/types";
import { nextFreeName } from "@/shared/structural/model/geometry";
import { IProgramAdapter } from "@/shared/structural/model/adapter";

import { atomVertices, atomGetVertices, atomSetVerticesResetDofs } from "../store/vertices";
import { atomEdges, atomGetEdges } from "../store/edges";
import { atomGetAreRestrictedOnTop } from "../store/areRestrictedsOnTop";
import { IInputReactVertices } from "../interfaces/vertices";
import { IInputReactEdges } from "../interfaces/edges";

/**
 * Armaduras 2D usa los ejes x (horizontal) y z (vertical). En la vista común el eje
 * vertical se llama y, así que aquí z ↔ y.
 */
export const LOAD_CATEGORY = "loads";
export const trussCategories = [{ id: LOAD_CATEGORY, label: "Cargas", color: "#e11d48" }];

export const atomModelView = atom<ISModel>((get) => {
  const vertices = get(atomGetVertices);
  const edges = get(atomGetEdges);
  const idByName = new Map(vertices.map((v) => [v.name, v.id]));
  return {
    dofPerNode: 2,
    nodes: vertices.map((v) => ({
      id: v.id,
      name: v.name,
      x: v.coordinateX,
      y: v.coordinateZ,
      restraints: { x: v.isRestrictedX, y: v.isRestrictedZ, z: false },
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
        I: 0,
      })),
    nodeLoads: vertices
      .filter((v) => v.forceX !== 0 || v.forceZ !== 0)
      .map((v) => ({ nodeId: v.id, category: LOAD_CATEGORY, fx: v.forceX, fy: v.forceZ, mz: 0 })),
    memberLoads: [],
    categories: trussCategories,
  };
});

function newVertex(name: string, x: number, y: number, id = uuidv4()): IInputReactVertices {
  return {
    id,
    name,
    coordinateX: x,
    coordinateZ: y,
    forceX: 0,
    forceZ: 0,
    displacementX: 0,
    displacementZ: 0,
    isRestrictedX: false,
    isRestrictedZ: false,
    springX: 0,
    springZ: 0,
    userDOFX: 0,
    userDOFZ: 0,
  };
}

export const atomModelAction = atom(null, (get, set, action: ModelAction) => {
  const vertices = get(atomVertices);
  const edges = get(atomEdges);
  const byId = (id: string) => vertices.find((v) => v.id === id);
  const resetDofs = () =>
    set(atomSetVerticesResetDofs, { areRestrictedOnTop: get(atomGetAreRestrictedOnTop) });
  const defaultProps = () => {
    const last = edges.at(-1);
    return last ? { area: last.area, elasticity: last.elasticity } : { area: 0.01, elasticity: 2e8 };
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
            v.coordinateZ = action.y;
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
          const apply = (now: boolean, A: "X" | "Z") => {
            if (now && !v[`isRestricted${A}`]) {
              v[`force${A}`] = 0;
              v[`spring${A}`] = 0;
            }
            if (!now && v[`isRestricted${A}`]) v[`displacement${A}`] = 0;
            v[`isRestricted${A}`] = now;
          };
          apply(action.restraints.x, "X");
          apply(action.restraints.y, "Z");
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
          v.forceZ = v.isRestrictedZ ? 0 : action.fy;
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
      set(atomEdges, [...edges, { id, name, from: from.name, to: to.name, ...defaultProps() }]);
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
          }
        }),
      );
      return;
    }
    case "deleteMember": {
      set(atomEdges, edges.filter((e) => e.id !== action.id));
      return;
    }
    case "setMemberLoads":
      // Las armaduras solo llevan cargas en los nudos.
      return;
    case "replaceModel": {
      const props = defaultProps();
      const nameById = new Map(action.model.nodes.map((n) => [n.id, n.name]));
      set(
        atomVertices,
        action.model.nodes.map((n) => {
          const v = newVertex(n.name, n.x, n.y, n.id);
          v.isRestrictedX = n.restraints.x;
          v.isRestrictedZ = n.restraints.y;
          return v;
        }),
      );
      set(
        atomEdges,
        action.model.members.map(
          (m): IInputReactEdges => ({
            id: m.id,
            name: m.name,
            from: nameById.get(m.from) ?? "",
            to: nameById.get(m.to) ?? "",
            ...props,
          }),
        ),
      );
      resetDofs();
      return;
    }
  }
});

export const atomModelSnapshot = atom(
  (get) => ({ vertices: get(atomVertices), edges: get(atomEdges) }),
  (_get, set, snapshot: { vertices: IInputReactVertices[]; edges: IInputReactEdges[] }) => {
    set(atomVertices, snapshot.vertices);
    set(atomEdges, snapshot.edges);
  },
);

export type TrussSnapshot = { vertices: IInputReactVertices[]; edges: IInputReactEdges[] };

export const trussAdapter: IProgramAdapter<TrussSnapshot> = {
  key: "armaduras-2d",
  title: "Armaduras 2D",
  modelAtom: atomModelView,
  actionAtom: atomModelAction,
  snapshotAtom: atomModelSnapshot,
  isSnapshot: (value): value is TrussSnapshot =>
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as TrussSnapshot).vertices) &&
    Array.isArray((value as TrussSnapshot).edges) &&
    (value as TrussSnapshot).vertices.every((v) => "coordinateZ" in v),
};
