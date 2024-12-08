import { atom } from "jotai";
import { IErrorFEM } from "../../interfaces/errors";
import { atomGetEdgeComputedAttributes, atomGetEdges } from "../edges";
import { loadCategoriesArray } from "../../interfaces/loadCategories";

export const atomGetFEMErrors = atom((get) => {
  const edges = get(atomGetEdges);
  const edgesComputedAttributes = get(atomGetEdgeComputedAttributes);

  const femErrors: IErrorFEM[] = [];
  if (edgesComputedAttributes.isOk === false) {
    femErrors.push({
      name: "Error en la longitud de los elementos",
      message: `La longitud de los elementos no se pudo calcular.`,
      typeError: "fem",
      errorCode: "e230",
      severity: "error",
    });
    return femErrors;
  }

  const edgesData = edgesComputedAttributes.payload;

  loadCategoriesArray.forEach((loadCategory) => {
    // Validación de cargas puntuales
    edges.forEach((edgeRow, index) => {
      edgeRow["fem"][loadCategory]["point"].forEach((pointLoad, i) => {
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

        if (
          pointLoad.position < 0 ||
          pointLoad.position > edgesData[index].length
        ) {
          femErrors.push({
            name: "Ubicación de carga puntual fuera de rango",
            message: `La carga puntual ${i + 1} de la barra ${edges[i].name} tiene una ubicación fuera de rango. La longitud de la barra es ${edgesData[index].length}.`,
            typeError: "fem",
            errorCode: "e233",
            severity: "error",
          });
        }
      });
    });

    // Validación de cargas uniformemente distribuidas
    edges.forEach((edgeRow, index) => {
      edgeRow["fem"][loadCategory]["distributedUniformly"].forEach(
        (pointLoad, i) => {
          if (isNaN(pointLoad.load)) {
            femErrors.push({
              name: "Magnitud de la carga distribuida no numérica",
              message: `El momento ${i + 1} de la barra ${edges[i].name} tiene una magnitud no numérica.`,
              typeError: "fem",
              errorCode: "e234",
              severity: "error",
            });
          }
        },
      );
    });

    // Validación de cargas uniformemente distribuidas intermedias
    edges.forEach((edgeRow, index) => {
      edgeRow["fem"][loadCategory]["distributedIntermediate"].forEach(
        (e, i) => {
          if (isNaN(exports.load)) {
            femErrors.push({
              name: "Magnitud de la carga distribuida no numérica",
              message: `El momento ${i + 1} de la barra ${edges[i].name} tiene una magnitud no numérica.`,
              typeError: "fem",
              errorCode: "e235",
              severity: "error",
            });
          }

          if (isNaN(e.start)) {
            femErrors.push({
              name: "Inicio de la carga distribuida con valor no numérico",
              message: `La carga puntual ${i + 1} de la barra ${edges[i].name} tiene un valor de inicio no numérico.`,
              typeError: "fem",
              errorCode: "e236",
              severity: "error",
            });
          }

          if (e.start < 0 || e.start > edgesData[index].length) {
            femErrors.push({
              name: "Ubicación del inicio de la carga distribuida fuera de rango",
              message: `La carga distribuida intermedia ${i + 1} de la barra ${edges[i].name} tiene una valor de inicio fuera de rango. La longitud de la barra es ${edgesData[index].length}.`,
              typeError: "fem",
              errorCode: "e237",
              severity: "error",
            });
          }

          if (isNaN(e.end)) {
            femErrors.push({
              name: "Fin de la carga distribuida con valor no numérico",
              message: `La carga puntual ${i + 1} de la barra ${edges[i].name} tiene un valor de fin no numérico.`,
              typeError: "fem",
              errorCode: "e238",
              severity: "error",
            });
          }

          if (e.end < 0 || e.end > edgesData[index].length) {
            femErrors.push({
              name: "Ubicación del fin de la carga distribuida fuera de rango",
              message: `La carga distribuida intermedia ${i + 1} de la barra ${edges[i].name} tiene una valor de fin fuera de rango. La longitud de la barra es ${edgesData[index].length}.`,
              typeError: "fem",
              errorCode: "e239",
              severity: "error",
            });
          }
        },
      );
    });

    // Validación de momentos
    edges.forEach((edgeRow, index) => {
      edgeRow["fem"][loadCategory]["moment"].forEach((pointLoad, i) => {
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

        if (
          pointLoad.position < 0 ||
          pointLoad.position > edgesData[index].length
        ) {
          femErrors.push({
            name: "Ubicación de carga puntual fuera de rango",
            message: `La carga puntual ${i + 1} de la barra ${edges[i].name} tiene una ubicación fuera de rango. La longitud de la barra es ${edgesData[index].length}.`,
            typeError: "fem",
            errorCode: "e237",
            severity: "error",
          });
        }
      });
    });
  });

  return femErrors;
});
