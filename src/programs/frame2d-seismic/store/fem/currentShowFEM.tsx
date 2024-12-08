import { atom } from "jotai";
import { ILoadCategoriesTypes } from "../../interfaces/loadCategories";

type IShowFEMType = ILoadCategoriesTypes | "total";

const atomCurrentShowFEM = atom<IShowFEMType>("total");

export const atomGetCurrentShowFEM = atom((get) => get(atomCurrentShowFEM));

export const atomSetCurrentShowFEM = atom(
  null,
  (get, set, value: IShowFEMType) => {
    set(atomCurrentShowFEM, value);
  },
);
