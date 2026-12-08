import { atom } from "jotai";
import { IErrors } from "../../interfaces/errors";
import { atomGetEdgesErrors } from "./edgesErrors";
import { atomGetVerticesErrors } from "./verticesErrors";
import { atomGetFEMErrors } from "./femErrors";

const atomErrors = atom<IErrors[]>((get) => {
  const edgesErrors = get(atomGetEdgesErrors);
  const verticesErrors = get(atomGetVerticesErrors);
  // const femErrors = get(atomGetFEMErrors);

  return [
    ...structuredClone(edgesErrors),
    ...structuredClone(verticesErrors),
    // ...structuredClone(femErrors),
  ];
});

export const atomGetErrors = atom((get) => get(atomErrors));
