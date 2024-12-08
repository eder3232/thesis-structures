import { atom } from "jotai";

const atomFactorDead = atom(1.4);
export const atomGetFactorDead = atom((get) => get(atomFactorDead));

export const atomGetSetFactorDead = atom(
  (get) => get(atomFactorDead),
  (_get, set, value: number) => {
    set(atomFactorDead, value);
  },
);

const atomFactorLive = atom(1.7);
export const atomGetFactorLive = atom((get) => get(atomFactorLive));
export const atomGetSetFactorLive = atom(
  (get) => get(atomFactorLive),
  (_get, set, value: number) => {
    set(atomFactorLive, value);
  },
);
