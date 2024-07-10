import { atom } from 'jotai'
import { atomGetErrors } from '../errors/errors'
import { atomGetVertices } from '../vertices'
import { atomGetEdges } from '../edges'
import { ICoordinate3D } from '../../interfaces/utils'
import { atomGetResults } from '../results'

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

  const results = get(atomGetResults)

  const edges = results.data.edges
  // const vertices = get(atomGetVertices)
  const vertices = results.data.vertices

  response.points = Array.from(vertices.values()).map((vertex) => ({
    name: vertex.id,
    coordinates3d: [
      vertex.coordinates.x,
      vertex.coordinates.y,
      vertex.coordinates.z,
    ],
  }))

  response.lines = Array.from(edges.values()).map((edge) => {
    const xFrom = edge.coordinates.i.x
    const yFrom = edge.coordinates.i.y
    const zFrom = edge.coordinates.i.z

    const xTo = edge.coordinates.j.x
    const yTo = edge.coordinates.j.y
    const zTo = edge.coordinates.j.z

    const interpValue = 0.25

    const xText = xFrom + interpValue * (xTo - xFrom)
    const yText = yFrom + interpValue * (yTo - yFrom)
    const zText = zFrom + interpValue * (zTo - zFrom)

    return {
      name: edge.id,
      coordinates3dName: [xText, yText, zText],
      coordinates3dFrom: [xFrom, yFrom, zFrom],
      coordinates3dTo: [xTo, yTo, zTo],
      // coordinates3dName: [xText, zText, yText],
      // coordinates3dFrom: [xFrom, zFrom, yFrom],
      // coordinates3dTo: [xTo, zTo, yTo],
    }
  })

  const forces: IForce[] = []

  Array.from(vertices.values()).map((vertex) => {
    const obj: IForce = {
      forceValue: 0,
      applicationPoint: [
        vertex.coordinates.x,
        vertex.coordinates.y,
        vertex.coordinates.z,
      ],
      directorCosines: [0, 0, 0],
    }
    if (vertex.forces.x !== 0) {
      obj.forceValue = vertex.forces.x
      if (vertex.forces.x > 0) {
        obj.directorCosines = [0, 0, 270]
      } else {
        obj.directorCosines = [0, 0, 90]
      }
      forces.push(obj)
    }
  })

  Array.from(vertices.values()).map((vertex) => {
    const obj: IForce = {
      forceValue: 0,
      applicationPoint: [
        vertex.coordinates.x,
        vertex.coordinates.y,
        vertex.coordinates.z,
      ],
      directorCosines: [0, 0, 0],
    }
    if (vertex.forces.y !== 0) {
      obj.forceValue = vertex.forces.y
      if (vertex.forces.y > 0) {
        obj.directorCosines = [0, 0, 0]
      } else {
        obj.directorCosines = [180, 0, 0]
      }
      forces.push(obj)
    }
  })

  Array.from(vertices.values()).map((vertex) => {
    const obj: IForce = {
      forceValue: 0,
      applicationPoint: [
        vertex.coordinates.x,
        vertex.coordinates.y,
        vertex.coordinates.z,
      ],
      directorCosines: [0, 0, 0],
    }

    if (vertex.forces.z !== 0) {
      obj.forceValue = vertex.forces.z
      if (vertex.forces.z > 0) {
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
