import { edges1 } from "./../../../data/exampleNode1";
import { IEdge } from "../../../logic/edges";
import { IInputReactFEM } from "../../fem/fem";
import { IResponseResults } from "../../results";
import { IInputReactEdges } from "../../../interfaces/edges";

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
  fem,
  results,
  edgesReact,
  maxEdgeLength,
}: {
  fem: IInputReactFEM[];
  results: IResponseResults;
  edgesReact: IInputReactEdges[];
  maxEdgeLength: number;
}) {
  const response: IDiagramData[] = [];

  //iterar sobre cada edge en edges

  const edges = results.data.edges;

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

  edges.forEach((edge, index) => {
    //iterar sobre cada fem en fem

    const edgeIndex = edgesReact.findIndex((e) => e.name === edge.id);

    // Validar si no se encuentra el edge en edgesReact

    // if(edgeIndex===-1){
    //   return;
    // }

    const currentFEM = fem[edgeIndex];

    const isDrawable = !fem[edgeIndex].areUserInputCustomFEM;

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

    const factorMinimization = 5; //0.2 or 1/5

    const factorScale = ((1 / maxValue) * maxEdgeLength) / factorMinimization;

    let currentValue = initialValue;

    const isLoadPointCalculatedArray = currentFEM.loads.point.map(
      (pointLoad) => false,
    );

    for (let i = 0; i < numberOfPartitions; i++) {
      const currentPosition = i * step;
      // for point load
      for (let j = 0; j < currentFEM.loads.point.length; j++) {
        if (
          currentPosition > currentFEM.loads.point[j].position &&
          !isLoadPointCalculatedArray[j]
        ) {
          isLoadPointCalculatedArray[j] = true;
          currentValue -= currentFEM.loads.point[j].load;
        }
      }

      // for distributed load
      const lengthStep = lengthEdge / numberOfPartitions;
      for (let j = 0; j < currentFEM.loads.distributed.length; j++) {
        currentValue -= currentFEM.loads.distributed[j].load * lengthStep;
      }

      // for distributed intermediate
      const distributedIntermediate = currentFEM.loads.distributedIntermediate;
      for (let j = 0; j < distributedIntermediate.length; j++) {
        if (
          currentPosition > distributedIntermediate[j].start &&
          currentPosition > distributedIntermediate[j].end
        ) {
          currentValue -= distributedIntermediate[j].load * lengthStep;
        }
      }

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
