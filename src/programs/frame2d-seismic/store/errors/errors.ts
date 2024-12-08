import { atom } from "jotai";
import { IErrors } from "../../interfaces/errors";
import { atomGetEdgesErrors } from "./edgesErrors";
import { atomGetVerticesErrors } from "./verticesErrors";
import { atomGetFEMErrors } from "./femErrors";
import { atomGetDebounceError } from "./debounce";

const atomErrors = atom<IErrors[]>((get) => {
  const edgesErrors = get(atomGetEdgesErrors);
  const verticesErrors = get(atomGetVerticesErrors);
  // const femErrors = get(atomGetFEMErrors);
  const debounceError = get(atomGetDebounceError);

  return [
    ...structuredClone(edgesErrors),
    ...structuredClone(verticesErrors),
    // ...structuredClone(femErrors),
    ...structuredClone(debounceError),
  ];
});

export const atomGetErrors = atom((get) => get(atomErrors));
