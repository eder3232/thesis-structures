export interface IAxisCoordinates<T> {
  x: T
  y: T
}

export interface IAxisDOF<T> {
  x: T
  y: T
  z: T
}

export type TAxisCoordintes = keyof IAxisCoordinates<any>

export type TAxisDOF = keyof IAxisDOF<any>
