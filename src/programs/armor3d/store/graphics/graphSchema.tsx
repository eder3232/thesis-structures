import { atom } from 'jotai'
import { atomGetErrors } from '../errors/errors'
import { atomGetVertices } from '../vertices'
import { atomGetEdges } from '../edges'
import { ICoordinate3D } from '../../interfaces/utils'

type IStatus = 'prevalidationError' | 'ok'

export type IForce = {
  forceValue: number
  applicationPoint: ICoordinate3D
  directorCosines: ICoordinate3D
}

interface IResponse {
  status: IStatus
  points: Array<{
    name: string
    coordinates3d: ICoordinate3D
  }>
  lines: Array<{
    name: string
    coordinates3dName: ICoordinate3D
    coordinates3dFrom: ICoordinate3D
    coordinates3dTo: ICoordinate3D
  }>
  forces: IForce[]
}

export const atomGetGraphSchema = atom((get) => {
  const response: IResponse = {
    status: 'ok',
    points: [],
    lines: [],
    forces: [],
    // reactions: [],
  }

  const getErrors = get(atomGetErrors)

  if (getErrors.length > 0) {
    response.status = 'prevalidationError'
    return response
  }

  const vertices = get(atomGetVertices)
  const edges = get(atomGetEdges)

  response.points = vertices.map((vertex) => ({
    name: vertex.name,
    coordinates3d: [vertex.coordinateX, vertex.coordinateY, vertex.coordinateZ],
  }))

  response.lines = edges.map((edge) => {
    const xFrom = vertices.find(
      (vertex) => vertex.name === edge.from
    )!.coordinateX
    const xTo = vertices.find((vertex) => vertex.name === edge.to)!.coordinateX

    const yFrom = vertices.find(
      (vertex) => vertex.name === edge.from
    )!.coordinateY
    const yTo = vertices.find((vertex) => vertex.name === edge.to)!.coordinateY

    const zFrom = vertices.find(
      (vertex) => vertex.name === edge.from
    )!.coordinateZ
    const zTo = vertices.find((vertex) => vertex.name === edge.to)!.coordinateZ

    const interpValue = 0.25

    const xText = xFrom + interpValue * (xTo - xFrom)
    const yText = yFrom + interpValue * (yTo - yFrom)
    const zText = zFrom + interpValue * (zTo - zFrom)

    return {
      name: edge.name,
      coordinates3dName: [xText, yText, zText],
      coordinates3dFrom: [xFrom, yFrom, zFrom],
      coordinates3dTo: [xTo, yTo, zTo],
      // coordinates3dName: [xText, zText, yText],
      // coordinates3dFrom: [xFrom, zFrom, yFrom],
      // coordinates3dTo: [xTo, zTo, yTo],
    }
  })

  const forces: IForce[] = []

  vertices.map((vertex) => {
    const obj: IForce = {
      forceValue: 0,
      applicationPoint: [
        vertex.coordinateX,
        vertex.coordinateY,
        vertex.coordinateZ,
      ],
      directorCosines: [0, 0, 0],
    }
    if (vertex.forceX !== 0) {
      obj.forceValue = vertex.forceX
      if (vertex.forceX > 0) {
        obj.directorCosines = [0, 0, 270]
      } else {
        obj.directorCosines = [0, 0, 90]
      }
      forces.push(obj)
    }
  })

  vertices.map((vertex) => {
    const obj: IForce = {
      forceValue: 0,
      applicationPoint: [
        vertex.coordinateX,
        vertex.coordinateY,
        vertex.coordinateZ,
      ],
      directorCosines: [0, 0, 0],
    }
    if (vertex.forceY !== 0) {
      obj.forceValue = vertex.forceY
      if (vertex.forceY > 0) {
        obj.directorCosines = [0, 0, 0]
      } else {
        obj.directorCosines = [180, 0, 0]
      }
      forces.push(obj)
    }
  })

  vertices.map((vertex) => {
    const obj: IForce = {
      forceValue: 0,
      applicationPoint: [
        vertex.coordinateX,
        vertex.coordinateY,
        vertex.coordinateZ,
      ],
      directorCosines: [0, 0, 0],
    }

    if (vertex.forceZ !== 0) {
      obj.forceValue = vertex.forceZ
      if (vertex.forceZ > 0) {
        obj.directorCosines = [90, 0, 0]
      } else {
        obj.directorCosines = [-90, 0, 0]
      }
      forces.push(obj)
    }
  })

  response.forces = forces

  return response
})
