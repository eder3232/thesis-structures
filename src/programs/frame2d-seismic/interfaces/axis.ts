const BaseAxisCoordinatesArray = ["x", "y"] as const;
const BaseAxisDOFArray = ["x", "y", "z"] as const;

export type TAxisCoordinates = (typeof BaseAxisCoordinatesArray)[number];
export type TAxisDOF = (typeof BaseAxisDOFArray)[number];

export function createInitialValuesAxisCoordinates<T>(
  initialValue: T,
): Record<TAxisCoordinates, T> {
  return BaseAxisCoordinatesArray.reduce(
    (acc, key) => {
      acc[key] = initialValue;
      return acc;
    },
    {} as Record<TAxisCoordinates, T>,
  );
}

export function createInitialValuesAxisDOF<T>(
  initialValue: T,
): Record<TAxisDOF, T> {
  return BaseAxisDOFArray.reduce(
    (acc, key) => {
      acc[key] = initialValue;
      return acc;
    },
    {} as Record<TAxisDOF, T>,
  );
}

export const AxisCoordinatesArray: readonly TAxisCoordinates[] = [
  ...BaseAxisCoordinatesArray,
] as const;
export const AxisDOFArray: readonly TAxisDOF[] = [...BaseAxisDOFArray] as const;

export type IAxisCoordinates<T> = {
  [K in (typeof AxisCoordinatesArray)[number]]: T;
};

export type IAxisCoordinatesType = typeof AxisCoordinatesArray;

export type IAxisDOF<T> = {
  [K in (typeof AxisDOFArray)[number]]: T;
};

export type IAxisDOFType = typeof AxisDOFArray;
