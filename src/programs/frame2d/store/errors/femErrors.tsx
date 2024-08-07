import { atom } from "jotai";
import { atomGetFEM } from "../fem/fem";
import { IErrorFEM } from "../../interfaces/errors";
import { atomGetEdgeLength, atomGetEdges } from "../edges";

export const atomGetFEMErrors = atom((get) => {
  const edges = get(atomGetEdges);
  const fem = get(atomGetFEM);
  const edgesLength = get(atomGetEdgeLength);

  const femErrors: IErrorFEM[] = [];
  if (edgesLength === null) {
    femErrors.push({
      name: "Error en la longitud de los elementos",
      message: `La longitud de los elementos no se pudo calcular.`,
      typeError: "fem",
      errorCode: "e230",
      severity: "error",
    });
    return femErrors;
  }

  // Validación de cargas puntuales
  fem.forEach((femRow, index) => {
    femRow.loads.point.forEach((pointLoad, i) => {
      if (isNaN(pointLoad.load)) {
        femErrors.push({
          name: "Magnitud de carga puntual no numérica",
          message: `La carga puntual ${i + 1} de la barra ${edges[i].name} tiene una magnitud no numérica.`,
          typeError: "fem",
          errorCode: "e231",
          severity: "error",
        });
      }
      if (isNaN(pointLoad.position)) {
        femErrors.push({
          name: "Ubicación de carga puntual no numérica",
          message: `La carga puntual ${i + 1} de la barra ${edges[i].name} tiene una ubicación no numérica.`,
          typeError: "fem",
          errorCode: "e232",
          severity: "error",
        });
      }

      if (pointLoad.position < 0 || pointLoad.position > edgesLength[index]) {
        femErrors.push({
          name: "Ubicación de carga puntual fuera de rango",
          message: `La carga puntual ${i + 1} de la barra ${edges[i].name} tiene una ubicación fuera de rango. La longitud de la barra es ${edgesLength[index]}.`,
          typeError: "fem",
          errorCode: "e233",
          severity: "error",
        });
      }
    });
  });

  // Validación de cargas uniformemente distribuidas
  fem.forEach((femRow, index) => {
    femRow.loads.distributed.forEach((pointLoad, i) => {
      if (isNaN(pointLoad.load)) {
        femErrors.push({
          name: "Magnitud de la carga distribuida no numérica",
          message: `El momento ${i + 1} de la barra ${edges[i].name} tiene una magnitud no numérica.`,
          typeError: "fem",
          errorCode: "e234",
          severity: "error",
        });
      }
    });
  });

  // Validación de momentos
  fem.forEach((femRow, index) => {
    femRow.loads.moment.forEach((pointLoad, i) => {
      if (isNaN(pointLoad.load)) {
        femErrors.push({
          name: "Magnitud del momento no numérica",
          message: `El momento ${i + 1} de la barra ${edges[i].name} tiene una magnitud no numérica.`,
          typeError: "fem",
          errorCode: "e235",
          severity: "error",
        });
      }
      if (isNaN(pointLoad.position)) {
        femErrors.push({
          name: "Ubicación de carga puntual no numérica",
          message: `El momento ${i + 1} de la barra ${edges[i].name} tiene una ubicación no numérica.`,
          typeError: "fem",
          errorCode: "e236",
          severity: "error",
        });
      }

      if (pointLoad.position < 0 || pointLoad.position > edgesLength[index]) {
        femErrors.push({
          name: "Ubicación de carga puntual fuera de rango",
          message: `La carga puntual ${i + 1} de la barra ${edges[i].name} tiene una ubicación fuera de rango. La longitud de la barra es ${edgesLength[index]}.`,
          typeError: "fem",
          errorCode: "e237",
          severity: "error",
        });
      }
    });
  });

  return femErrors;
});
