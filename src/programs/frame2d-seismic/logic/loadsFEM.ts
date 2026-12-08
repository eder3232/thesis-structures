import { ILoads } from "../interfaces/loadTypes";
import { IFEM } from "../interfaces/fem";
import {
  femMomentLoad,
  femPartialUniformLoad,
  femPointLoad,
  femUniformLoad,
  sumFixedEndForces,
} from "../../../shared/structural/fem/fixedEndForces";

/**
 * Suma los FEM (ejes locales) de todas las cargas de una categoría de una barra,
 * calculados con la longitud ACTUAL de la barra. Así, si se mueve un nudo,
 * los FEM se recalculan en vez de quedar con la longitud que tenía al escribir la carga.
 */
export function computeLoadsFEM(loads: ILoads, length: number): IFEM {
  return sumFixedEndForces([
    ...loads.point.map((l) => femPointLoad(l.load, l.position, length)),
    ...loads.distributedUniformly.map((l) => femUniformLoad(l.load, length)),
    ...loads.distributedIntermediate.map((l) =>
      femPartialUniformLoad(l.load, l.start, l.end, length),
    ),
    ...loads.moment.map((l) => femMomentLoad(l.load, l.position, length)),
    // Los FEM personalizados los escribe el usuario: se usan tal cual.
    ...loads.custom.map((l) => ({
      femIX: l.femIX,
      femIY: l.femIY,
      femIZ: l.femIZ,
      femJX: l.femJX,
      femJY: l.femJY,
      femJZ: l.femJZ,
    })),
  ]);
}
