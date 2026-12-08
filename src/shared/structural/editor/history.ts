import { Atom, atom, WritableAtom } from "jotai";

import { ModelAction } from "../model/types";
import { IProgramAdapter } from "../model/adapter";

const LIMIT = 100;

export interface IHistoryAtoms {
  canUndo: Atom<boolean>;
  canRedo: Atom<boolean>;
  /** Aplica acciones como un solo paso de deshacer. Devuelve el id creado, si hay. */
  dispatch: WritableAtom<null, [ModelAction | ModelAction[]], string | undefined>;
  /** Guarda el estado actual sin cambiarlo (al empezar a arrastrar un nudo). */
  checkpoint: WritableAtom<null, [], void>;
  /** Aplica una acción sin guardar (los pasos intermedios de un arrastre). */
  apply: WritableAtom<null, [ModelAction], string | undefined>;
  undo: WritableAtom<null, [], void>;
  redo: WritableAtom<null, [], void>;
  /** Vuelve al último checkpoint y lo descarta (una transacción que falló). */
  rollback: WritableAtom<null, [], void>;
}

const cache = new WeakMap<object, IHistoryAtoms>();

/**
 * Deshacer/rehacer con fotos del estado del programa (snapshotAtom). Las stores usan
 * immer, así que cada foto es inmutable y guardarla cuesta solo una referencia.
 */
export function historyFor<T>(adapter: IProgramAdapter<T>): IHistoryAtoms {
  const cached = cache.get(adapter);
  if (cached) return cached;

  const past = atom<T[]>([]);
  const future = atom<T[]>([]);

  const checkpoint = atom(null, (get, set) => {
    set(past, [...get(past), get(adapter.snapshotAtom)].slice(-LIMIT));
    set(future, []);
  });

  const apply = atom(null, (_get, set, action: ModelAction) => set(adapter.actionAtom, action));

  // las acciones devuelven el id del elemento creado (no son mensajes de error)
  const dispatch = atom(null, (get, set, input: ModelAction | ModelAction[]) => {
    const before = get(adapter.snapshotAtom);
    let result: string | undefined;
    for (const action of Array.isArray(input) ? input : [input]) result = set(adapter.actionAtom, action) ?? result;
    if (get(adapter.snapshotAtom) !== before) {
      set(past, [...get(past), before].slice(-LIMIT));
      set(future, []);
    }
    return result;
  });

  const undo = atom(null, (get, set) => {
    const stack = get(past);
    if (stack.length === 0) return;
    set(future, [get(adapter.snapshotAtom), ...get(future)].slice(0, LIMIT));
    set(adapter.snapshotAtom, stack[stack.length - 1]);
    set(past, stack.slice(0, -1));
  });

  const redo = atom(null, (get, set) => {
    const [next, ...rest] = get(future);
    if (next === undefined) return;
    set(past, [...get(past), get(adapter.snapshotAtom)].slice(-LIMIT));
    set(adapter.snapshotAtom, next);
    set(future, rest);
  });

  const rollback = atom(null, (get, set) => {
    const stack = get(past);
    if (stack.length === 0) return;
    set(adapter.snapshotAtom, stack[stack.length - 1]);
    set(past, stack.slice(0, -1));
  });

  const atoms: IHistoryAtoms = {
    canUndo: atom((get) => get(past).length > 0),
    canRedo: atom((get) => get(future).length > 0),
    dispatch,
    checkpoint,
    apply,
    undo,
    redo,
    rollback,
  };
  cache.set(adapter, atoms);
  return atoms;
}
