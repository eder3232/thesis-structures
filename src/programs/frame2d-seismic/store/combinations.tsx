import { atom } from "jotai";

import { ILoadCombination } from "@/shared/structural/combinations/combinations";

/**
 * Combinaciones de carga por defecto (E.060 de 2009, con sismo en ambos sentidos).
 * La de servicio va primero porque es la que se usa para revisar desplazamientos.
 */
export const defaultSeismicCombinations = (): ILoadCombination[] => [
  { id: "service", name: "Servicio", factors: { dead: 1, live: 1, seismic: 0 } },
  { id: "u1", name: "U1", factors: { dead: 1.4, live: 1.7, seismic: 0 } },
  { id: "u2", name: "U2 sismo →", factors: { dead: 1.25, live: 1.25, seismic: 1 } },
  { id: "u3", name: "U3 sismo ←", factors: { dead: 1.25, live: 1.25, seismic: -1 } },
  { id: "u4", name: "U4 sismo →", factors: { dead: 0.9, live: 0, seismic: 1 } },
  { id: "u5", name: "U5 sismo ←", factors: { dead: 0.9, live: 0, seismic: -1 } },
];

export const atomCombinations = atom<ILoadCombination[]>(defaultSeismicCombinations());

/** Combinación que se desarrolla paso a paso en la pestaña Procedimiento. */
const atomProcedureCombinationId = atom<string>("service");

export const atomProcedureCombination = atom(
  (get) => {
    const list = get(atomCombinations);
    return list.find((c) => c.id === get(atomProcedureCombinationId)) ?? list[0];
  },
  (_get, set, id: string) => set(atomProcedureCombinationId, id),
);
