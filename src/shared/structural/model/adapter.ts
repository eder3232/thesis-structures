import type { Atom, WritableAtom } from "jotai";

import type { ISModel, ModelAction } from "./types";

/**
 * Lo que cada programa entrega al núcleo compartido para que el visor, el editor
 * y el guardado funcionen sobre sus propios datos.
 */
export interface IProgramAdapter<TSnapshot = unknown> {
  /** Identificador estable (se usa en localStorage y nombres de archivo). */
  key: string;
  title: string;
  modelAtom: Atom<ISModel>;
  actionAtom: WritableAtom<null, [ModelAction], string | undefined>;
  /** Todo el estado editable del programa: deshacer/rehacer y archivos. */
  snapshotAtom: WritableAtom<TSnapshot, [TSnapshot], void>;
  /** Valida un snapshot leído de un archivo antes de aplicarlo. */
  isSnapshot: (value: unknown) => value is TSnapshot;
}
