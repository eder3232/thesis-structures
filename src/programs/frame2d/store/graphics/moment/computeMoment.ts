import { edges1 } from "./../../../data/exampleNode1";
import { IEdge } from "../../../logic/edges";
import { IInputReactFEM } from "../../fem/fem";
import { IResponseResults } from "../../results";
import { IInputReactEdges } from "../../../interfaces/edges";

interface IData {
  x: number;
  y: number;
  value: number;
}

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

export function computeMoment({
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
    const initialValue = edge.solution.internalForces[2][0] || 0;
    const finalValue = edge.solution.internalForces[5][0] || 0;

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

    const dataShear: IData[] = [];

    const dataMoment: IData[] = [];

    const lengthEdge = edge.lengthEdge;

    const xi = edge.coordinates.i.x;
    const yi = edge.coordinates.i.y;

    const xj = edge.coordinates.j.x;
    const yj = edge.coordinates.j.y;

    const internalForces = results.results.utils.internalForces.get(edge.id);

    const initialShearValue =
      internalForces?.solution.internalForces[1][0] || 0;

    const finalShearValue = internalForces?.solution.internalForces[4][0] || 0;

    const initialMomentValue = -(
      internalForces?.solution.internalForces[2][0] || 0
    );

    const finalMomentValue = -(
      internalForces?.solution.internalForces[5][0] || 0
    );

    const numberOfPartitions = 50;

    // ahora hay que dividir la barra en 20 partes iguales, y calcular el valor de la fuerza cortante en cada una de ellas, por ahora sera constante e igual al initialValue

    const step = lengthEdge / numberOfPartitions;

    const factorMinimization = 10; //0.2 or 1/5

    const factorScale = ((1 / maxValue) * maxEdgeLength) / factorMinimization;

    let currentShearValue = initialShearValue;

    let currentMomentValue = initialMomentValue;

    const isLoadPointCalculatedArray = currentFEM.loads.point.map(
      (pointLoad) => false,
    );

    for (let i = 0; i < numberOfPartitions; i++) {
      // for point load
      for (let j = 0; j < currentFEM.loads.point.length; j++) {
        if (
          i * step > currentFEM.loads.point[j].position &&
          !isLoadPointCalculatedArray[j]
        ) {
          isLoadPointCalculatedArray[j] = true;
          currentShearValue -= currentFEM.loads.point[j].load;
        }
      }

      // for distributed load
      const lengthStep = lengthEdge / numberOfPartitions;
      for (let j = 0; j < currentFEM.loads.distributed.length; j++) {
        currentShearValue -= currentFEM.loads.distributed[j].load * lengthStep;
      }

      dataShear.push({
        x: i * step,
        y: currentShearValue * factorScale,
        value: currentShearValue,
      });
    }

    for (let i = 0; i < numberOfPartitions; i++) {
      //for each value in dataShear calculate the moment value
      currentMomentValue += (dataShear[i].y / factorScale) * step;

      // for point moment
      for (let j = 0; j < currentFEM.loads.moment.length; j++) {
        if (
          i * step > currentFEM.loads.moment[j].position &&
          !isLoadPointCalculatedArray[j]
        ) {
          isLoadPointCalculatedArray[j] = true;
          currentMomentValue -= currentFEM.loads.moment[j].load;
        }
      }

      dataMoment.push({
        x: i * step,
        y: -currentMomentValue * factorScale,
        value: currentMomentValue,
      });
    }

    response.push({
      edgeId: edge.id,
      isDrawable: isDrawable,
      data: dataMoment,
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

export type IComputeMoment = ReturnType<typeof computeMoment>;
