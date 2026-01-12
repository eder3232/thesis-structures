import { atom } from "jotai";
import { atomGetResults } from "../../results";
import { atomGetErrors } from "../../errors/errors";
import { ICoordinate3D } from "../../../interfaces/utils";
import { atomGetGraphShear } from "../global/shear/graphShear";
import { IComputeMoment } from "../global/moment/computeMoment";

type IStatus = "preValidationError" | "ok";

interface IResponse {
  status: IStatus;
  points: Array<{
    name: string;
    coordinates3d: ICoordinate3D;
  }>;
  lines: Array<{
    name: string;
    coordinates3dName: ICoordinate3D;
    coordinates3dFrom: ICoordinate3D;
    coordinates3dTo: ICoordinate3D;
  }>;
  // forces: IForce[];
  // reactions: IReaction[];
  diagrams: IComputeMoment;
}

function mayorValorAlejadoCero(a: number, b: number): number {
  // Si ambos son negativos, comparar por el valor absoluto
  if (a < 0 && b < 0) {
    return Math.abs(a) > Math.abs(b) ? a : b;
  }
  // Comparar normalmente para casos mixtos o positivos
  return a > b ? a : b;
}
export const atomGetGraphEnvelopShear = atom<IResponse>((get) => {
  const response: IResponse = {
    status: "ok",
    points: [],
    lines: [],
    // forces: [],
    // reactions: [],
    diagrams: [],
  };

  //TODO: Validaciones
  const getErrors = get(atomGetErrors);

  if (getErrors.length > 0) {
    response.status = "preValidationError";
    return response;
  }
  const graphShear = get(atomGetGraphShear);

  response.points = graphShear.cases.seismicLeft.points;
  response.lines = graphShear.cases.seismicLeft.lines;
  response.diagrams = graphShear.cases.seismicLeft.diagrams;

  response.diagrams.forEach((diagram) => {
    diagram.data = diagram.data.map((d) => {
      return {
        ...d,
        value: mayorValorAlejadoCero(
          d.value,
          graphShear.cases.seismicRight.diagrams[0].data[0].value,
        ),
      };
    });
  });

  return response;
});
