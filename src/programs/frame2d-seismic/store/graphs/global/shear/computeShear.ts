import {
  arrayCases,
  IFrame2DResults,
  IResponseResults,
} from "../../../../interfaces/results";
import { IInputReactEdges } from "../../../../interfaces/edges";
import { IEdge, IEdgesGetData } from "../../../../logic/edges";
import { loadCategoriesArray } from "../../../../interfaces/loadCategories";

export interface IDiagramData {
  edgeId: string;
  isDrawable: boolean;
  data: Array<{ x: number; y: number; value: number }>;
  coordinates: {
    i: {
      x: number;
      y: number;
    };
    j: {
      x: number;
      y: number;
    };
  };
  angle: number;
  step: number;
}

export function computeShear({
  results,
  edgesReact,
  maxEdgeLength,
}: {
  results: {
    data: IEdgesGetData;
    results: IFrame2DResults;
  };
  edgesReact: IInputReactEdges[];
  maxEdgeLength: number;
}) {
  const response: IDiagramData[] = [];

  //iterar sobre cada edge en edges

  const edgesFromResult = results.data.edges;

  // const edges = results.data.edges;

  const allValues = Array.from(
    results.results.utils.internalForces.values(),
  ).map((edge) => {
    const initialValue = edge.solution.internalForces[1][0] || 0;
    const finalValue = edge.solution.internalForces[4][0] || 0;

    if (Math.abs(initialValue) > Math.abs(finalValue)) {
      return Math.abs(initialValue);
    } else {
      return Math.abs(finalValue);
    }
  });

  const maxValue = Math.max(...allValues);

  // console.log("all values");
  // console.log(allValues);

  edgesFromResult.forEach((edge, index) => {
    const edgeIndex = edgesReact.findIndex((e) => e.name === edge.id);

    const currentEdgeReact = edgesReact[edgeIndex];

    const isDrawable =
      edgesReact[edgeIndex].fem.dead.custom.length === 0 &&
      edgesReact[edgeIndex].fem.live.custom.length === 0;

    const data = [];

    const lengthEdge = edge.lengthEdge;

    const xi = edge.coordinates.i.x;
    const yi = edge.coordinates.i.y;

    const xj = edge.coordinates.j.x;
    const yj = edge.coordinates.j.y;

    const internalForces = results.results.utils.internalForces.get(edge.id);

    const initialValue = internalForces?.solution.internalForces[1][0] || 0;

    const finalValue = internalForces?.solution.internalForces[4][0] || 0;

    const numberOfPartitions = 50;

    // ahora hay que dividir la barra en 20 partes iguales, y calcular el valor de la fuerza cortante en cada una de ellas, por ahora sera constante e igual al initialValue

    // const shearValue = 5000;
    const shearValue = initialValue;

    const step = lengthEdge / numberOfPartitions;

    const lengthStep = lengthEdge / numberOfPartitions;

    const factorMinimization = 5; //0.2 or 1/5

    const factorScale = ((1 / maxValue) * maxEdgeLength) / factorMinimization;

    let currentValue = initialValue;

    for (let i = 0; i < numberOfPartitions; i++) {
      const currentPosition = i * step;
      // for point load
      loadCategoriesArray.forEach((loadCategory) => {
        const isLoadPointCalculatedArray = currentEdgeReact.fem.dead.point.map(
          (pointLoad) => false,
        );

        const points = currentEdgeReact.fem[loadCategory].point;
        for (let j = 0; j < points.length; j++) {
          if (
            currentPosition > points[j].position &&
            !isLoadPointCalculatedArray[j]
          ) {
            isLoadPointCalculatedArray[j] = true;
            currentValue -= points[j].load;
          }
        }
      });

      // for distributed load
      loadCategoriesArray.forEach((loadCategory) => {
        // for distributed load
        const distributedUniformly =
          currentEdgeReact.fem[loadCategory].distributedUniformly;

        for (let j = 0; j < distributedUniformly.length; j++) {
          currentValue -= distributedUniformly[j].load * lengthStep;
        }
      });

      loadCategoriesArray.forEach((loadCategory) => {
        // for distributed intermediate
        const distributedIntermediate =
          currentEdgeReact.fem.dead.distributedIntermediate;

        for (let j = 0; j < distributedIntermediate.length; j++) {
          if (
            currentPosition > distributedIntermediate[j].start &&
            currentPosition < distributedIntermediate[j].end
          ) {
            currentValue -= distributedIntermediate[j].load * lengthStep;
          }
        }
      });

      data.push({
        x: i * step,
        y: currentValue * factorScale,
        value: currentValue,
      });
    }

    response.push({
      edgeId: edge.id,
      isDrawable: isDrawable,
      data,
      coordinates: {
        i: {
          x: xi,
          y: yi,
        },
        j: {
          x: xj,
          y: yj,
        },
      },
      angle: Math.atan2(yj - yi, xj - xi),
      step,
    });
  });

  return response;
}

export type IComputeShear = ReturnType<typeof computeShear>;
