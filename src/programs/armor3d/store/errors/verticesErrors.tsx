import { atom } from "jotai";
import { IErrorVertices } from "../../interfaces/errors";
import { atomGetVertices } from "../vertices";

export const atomGetVerticesErrors = atom<IErrorVertices[]>((get) => {
  const vertices = get(atomGetVertices);

  const verticesErrors: IErrorVertices[] = [];

  //Los nombres deben ser únicos y se debe saber cual es el que esta repetido

  const names = vertices.map((vertex) => vertex.name);

  const repeatedNames = names.filter(
    (name, index, names) => names.indexOf(name) !== index,
  );

  repeatedNames.forEach((name) => {
    const indexes = vertices
      .map((vertex, index) => (vertex.name === name ? index : -1))
      .filter((index) => index !== -1);

    indexes.forEach((index) => {
      verticesErrors.push({
        name: "Nombres de nudos repetidos",
        message: `El nudo ${name} esta repetido`,
        typeError: "vertices",
        errorCode: "e100",
        severity: "error",
      });
    });
  });

  // Los valores de fuerza y desplazamiento no deben ser NAN

  vertices.forEach((vertex, index) => {
    if (isNaN(vertex.forceX)) {
      verticesErrors.push({
        name: "Fuerza con valor no numérico.",
        message: `El nudo ${vertex.forceX} tiene un valor de fuerza no numérico en el eje X.`,
        typeError: "vertices",
        errorCode: "e110",
        severity: "error",
      });
    }
    if (isNaN(vertex.forceY)) {
      verticesErrors.push({
        name: "Fuerza con valor no numérico.",
        message: `El nudo ${vertex.forceY} tiene un valor de fuerza no numérico en el eje Y.`,
        typeError: "vertices",
        errorCode: "e110",
        severity: "error",
      });
    }
    if (isNaN(vertex.forceZ)) {
      verticesErrors.push({
        name: "Fuerza con valor no numérico.",
        message: `El nudo ${vertex.forceZ} tiene un valor de fuerza no numérico en el eje Z.`,
        typeError: "vertices",
        errorCode: "e110",
        severity: "error",
      });
    }
    if (isNaN(vertex.displacementX)) {
      verticesErrors.push({
        name: "Desplazamiento con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de desplazamiento no numérico en el eje X.`,
        typeError: "vertices",
        errorCode: "e111",
        severity: "error",
      });
    }
    if (isNaN(vertex.displacementY)) {
      verticesErrors.push({
        name: "Desplazamiento con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de desplazamiento no numérico en el eje Y.`,
        typeError: "vertices",
        errorCode: "e111",
        severity: "error",
      });
    }
    if (isNaN(vertex.displacementZ)) {
      verticesErrors.push({
        name: "Desplazamiento con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de desplazamiento no numérico en el eje Z.`,
        typeError: "vertices",
        errorCode: "e111",
        severity: "error",
      });
    }
    if (isNaN(vertex.springX)) {
      verticesErrors.push({
        name: "Resorte con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de resorte no numérico en el eje X.`,
        typeError: "vertices",
        errorCode: "e112",
        severity: "error",
      });
    }
    if (isNaN(vertex.springY)) {
      verticesErrors.push({
        name: "Resorte con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de resorte no numérico en el eje Y.`,
        typeError: "vertices",
        errorCode: "e112",
        severity: "error",
      });
    }
    if (isNaN(vertex.springZ)) {
      verticesErrors.push({
        name: "Resorte con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de resorte no numérico en el eje Z.`,
        typeError: "vertices",
        errorCode: "e112",
        severity: "error",
      });
    }
    if (isNaN(vertex.userDOFX)) {
      verticesErrors.push({
        name: "Grado de libertad con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de grado de libertad no numérico en el eje X.`,
        typeError: "vertices",
        errorCode: "e113",
        severity: "error",
      });
    }
    if (isNaN(vertex.userDOFY)) {
      verticesErrors.push({
        name: "Grado de libertad con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de grado de libertad no numérico en el eje Y.`,
        typeError: "vertices",
        errorCode: "e113",
        severity: "error",
      });
    }
    if (isNaN(vertex.userDOFZ)) {
      verticesErrors.push({
        name: "Grado de libertad con valor no numérico.",
        message: `El nudo ${vertex.name} tiene un valor de grado de libertad no numérico en el eje Z.`,
        typeError: "vertices",
        errorCode: "e113",
        severity: "error",
      });
    }
  });

  // Dentro de un nudo, un grado de libertad no puede tener una fuerza aplicada si este esta restringido y no puede tener un desplazamiento si este esta restringido

  vertices.forEach((vertex, index) => {
    if (vertex.isRestrainedX && vertex.forceX !== 0) {
      verticesErrors.push({
        name: "Fuerza aplicada en grado de libertad restringido",
        message: `El nudo ${vertex.name} tiene una fuerza aplicada en un grado de libertad restringido en el eje X. Un grado de libertad restringido no puede tener una fuerza aplicada.`,
        typeError: "vertices",
        errorCode: "e114",
        severity: "error",
      });
    }
    if (vertex.isRestrainedY && vertex.forceY !== 0) {
      verticesErrors.push({
        name: "Fuerza aplicada en grado de libertad restringido",
        message: `El nudo ${vertex.name} tiene una fuerza aplicada en un grado de libertad restringido en el eje Y. Un grado de libertad restringido no puede tener una fuerza aplicada.`,
        typeError: "vertices",
        errorCode: "e114",
        severity: "error",
      });
    }
    if (vertex.isRestrainedZ && vertex.forceZ !== 0) {
      verticesErrors.push({
        name: "Fuerza aplicada en grado de libertad restringido",
        message: `El nudo ${vertex.name} tiene una fuerza aplicada en un grado de libertad restringido en el eje Z. Un grado de libertad restringido no puede tener una fuerza aplicada.`,
        typeError: "vertices",
        errorCode: "e114",
        severity: "error",
      });
    }

    if (!vertex.isRestrainedX && vertex.displacementX !== 0) {
      verticesErrors.push({
        name: "Desplazamiento aplicado en grado de libertad no restringido",
        message: `El nudo ${vertex.name} tiene un desplazamiento aplicado en un grado de libertad no restringido en el eje X. Un grado de libertad no restringido no puede tener un desplazamiento aplicado.`,
        typeError: "vertices",
        errorCode: "e115",
        severity: "error",
      });
    }
    if (!vertex.isRestrainedY && vertex.displacementY !== 0) {
      verticesErrors.push({
        name: "Desplazamiento aplicado en grado de libertad no restringido",
        message: `El nudo ${vertex.name} tiene un desplazamiento aplicado en un grado de libertad no restringido en el eje Y. Un grado de libertad no restringido no puede tener un desplazamiento aplicado.`,
        typeError: "vertices",
        errorCode: "e115",
        severity: "error",
      });
    }
    if (!vertex.isRestrainedZ && vertex.displacementZ !== 0) {
      verticesErrors.push({
        name: "Desplazamiento aplicado en grado de libertad no restringido",
        message: `El nudo ${vertex.name} tiene un desplazamiento aplicado en un grado de libertad no restringido en el eje Z. Un grado de libertad no restringido no puede tener un desplazamiento aplicado.`,
        typeError: "vertices",
        errorCode: "e115",
        severity: "error",
      });
    }
  });

  return verticesErrors;
});
