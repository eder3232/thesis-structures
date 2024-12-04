export const AxisCoordinatesArray = ["x", "y"] as const;
export const AxisDOFArray = ["x", "y", "z"] as const;

export type IAxisCoordinates<T> = {
  [K in (typeof AxisCoordinatesArray)[number]]: T;
};

export type IAxisCoordinatesType = typeof AxisCoordinatesArray;

export type IAxisDOF<T> = {
  [K in (typeof AxisDOFArray)[number]]: T;
};

export type IAxisDOFType = typeof AxisDOFArray;

export type TAxisCoordinates = keyof IAxisCoordinates<any>;

export type TAxisDOF = keyof IAxisDOF<any>;
