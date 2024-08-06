export const errorsCode = {
  e100: {
    name: "Nombre de nudo duplicado",
    message: "No pueden haber dos nudos con el mismo nombre.",
    typeError: "vertices",
    errorCode: 100,
    severity: "error",
  },
  e110: {
    name: "Fuerza no numérica",
    message:
      "La fuerza aplicada sobre un nudo debe tener un valor numérico válido.",
    typeError: "vertices",
    errorCode: 110,
    severity: "error",
  },
  e111: {
    name: "Desplazamiento no numérico",
    message:
      "El desplazamiento aplicado sobre un nudo debe tener un valor numérico válido.",
    typeError: "vertices",
    errorCode: 102,
    severity: "error",
  },
  e112: {
    name: "Valor de resorte no numérico",
    message:
      "El valor del resorte aplicado sobre un nudo debe tener un valor numérico válido.",
    typeError: "vertices",
    errorCode: 112,
    severity: "error",
  },
  e113: {
    name: "Valor del grado de libertad no numérico",
    message:
      "El valor del grado de libertad aplicado sobre un nudo debe tener un valor numérico válido.",
    typeError: "vertices",
    errorCode: 113,
    severity: "error",
  },
  e114: {
    name: "Nudo con el mismo grado de libertad restringido y con fuerza aplicada",
    message:
      "El nudo tiene un grado de libertad restringido con una fuerza aplicada. No puede haber una fuerza aplicada en un grado de libertad restringido.",
    typeError: "vertices",
    errorCode: 114,
    severity: "error",
  },
  e115: {
    name: "Nudo con grado de libertad no restringido y con desplazamiento aplicado",
    message:
      "El nudo tiene un grado de libertad libre con un desplazamiento aplicado. No puede haber un desplazamiento aplicado en un grado de libertad libre.",
    typeError: "vertices",
    errorCode: 115,
    severity: "error",
  },
  e200: {
    name: "Nombre de resorte duplicado",
    message: "No pueden haber dos resortes con el mismo nombre.",
    typeError: "edges",
    errorCode: 200,
    severity: "error",
  },
  e210: {
    name: "Rigidez k no numérica",
    message: "La rigidez de un resorte debe ser un valor numerico.",
    typeError: "vertices",
    errorCode: 210,
    severity: "error",
  },
  e220: {
    name: "Nudo de resorte no existente",
    message: "El nudo de origin de un resorte no existe.",
    typeError: "edges",
    errorCode: 220,
    severity: "error",
  },
  e221: {
    name: "Nudo de resorte no existente",
    message: "El nudo de destino de un resorte no existe.",
    typeError: "edges",
    errorCode: 221,
    severity: "error",
  },
  e300: {
    name: "Error en la lógica.",
    message: "Error en la lógica al agregar un nudo",
    typeError: "logic",
    errorCode: 300,
    severity: "error",
  },
  e301: {
    name: "Error en la lógica.",
    message: "Error en la lógica al agregar un resorte",
    typeError: "logic",
    errorCode: 301,
    severity: "error",
  },
  e302: {
    name: "Matriz inversa irresoluble.",
    message: "Error al intentar obtener la inversa de la matriz kuu",
    typeError: "logic",
    errorCode: 302,
    severity: "error",
  },
};

export type IErrorsCode = keyof typeof errorsCode;
