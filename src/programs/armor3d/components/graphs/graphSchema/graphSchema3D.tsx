import {
  atomGetGraphSchema,
  IForce,
} from '@/programs/armor3d/store/graphics/graphSchema'
import {
  Billboard,
  CameraControls,
  CubeCamera,
  Cylinder,
  GizmoHelper,
  GizmoViewport,
  Line,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
  Sphere,
  Text3D,
  TransformControls,
  useFont,
} from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { useAtom } from 'jotai'
import { useRef } from 'react'
import { ICoordinate3D } from '../../../interfaces/utils'
import Arrow from './arrow'
import BillboardText from './billboardText'

const GraphSchema3D = () => {
  const [graph] = useAtom(atomGetGraphSchema)

  if (graph.status !== 'ok') return null
  return (
    <div>
      <div className="w-80 md:w-[500px] bg-primary/10 h-80 md:h-[500px]">
        <Canvas>
          <Content
            points={graph.points}
            lines={graph.lines}
            forces={graph.forces}
            // reactions={graph.reactions}
          />
        </Canvas>
      </div>
    </div>
  )
}

interface IContentProps {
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

const Content = ({ points, lines, forces }: IContentProps) => {
  const font2 = useFont('/font/Anta_Regular.json')
  const { size, viewport } = useThree()
  const aspect = size.width / size.height

  const minX = Math.min(...points.map((p) => p.coordinates3d[0]))
  const maxX = Math.max(...points.map((p) => p.coordinates3d[0]))
  const minY = Math.min(...points.map((p) => p.coordinates3d[1]))
  const maxY = Math.max(...points.map((p) => p.coordinates3d[1]))

  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const width = maxX - minX
  const height = maxY - minY

  const maxReferencialValue = Math.max(width, height)

  const zoom =
    Math.min(size.width / (width * aspect), size.height / height) * 0.6

  const sphereSize = maxReferencialValue / 100

  const textHeight = maxReferencialValue / 20
  // /////////////////////////

  const left = 0
  const right = width
  const top = height
  const bottom = 0

  return (
    <group>
      <axesHelper args={[3]} />
      <CameraControls makeDefault />
      <OrthographicCamera
        // Ajusta los argumentos para posicionar el [0,0,0] en la esquina inferior izquierda
        left={left}
        right={right}
        top={top}
        bottom={bottom}
        position={[centerX - width / 2, centerY - height / 2, 1000]} // Ajusta la posición de la cámara
        // zoom={zoom}
        makeDefault
        onUpdate={(camera) => camera.updateProjectionMatrix()} // Asegúrate de actualizar la matriz de proyección
      />

      <group>
        {lines.map((line, index) => (
          <group key={index}>
            <Text3D
              size={textHeight}
              height={0.025}
              font={font2.data}
              position={[
                line.coordinates3dName[0] + textHeight / 4,
                line.coordinates3dName[1] + textHeight / 4,
                line.coordinates3dName[2] + textHeight / 4,
              ]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <meshBasicMaterial color="black" />
              {line.name}
            </Text3D>

            <Line
              points={[line.coordinates3dFrom, line.coordinates3dTo]}
              color="black"
              lineWidth={2}
              dashed={false}
            />
          </group>
        ))}
      </group>

      <group>
        {points.map((point, index) => (
          <group key={index}>
            <Text3D
              height={0.025}
              size={textHeight}
              font={font2.data}
              position={[
                point.coordinates3d[0] + textHeight / 2,
                point.coordinates3d[1] + textHeight / 2,
                point.coordinates3d[2] + textHeight / 2,
              ]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <meshBasicMaterial color="purple" />
              {point.name}
            </Text3D>
            <Sphere position={point.coordinates3d} args={[sphereSize]}>
              <meshBasicMaterial color="purple" />
            </Sphere>
          </group>
        ))}
      </group>

      <group>
        {forces.map((force, index) => (
          <Arrow
            key={index}
            applicationPoint={force.applicationPoint}
            directorCosines={force.directorCosines}
            arrowSize={1}
            sphereSize={sphereSize}
            forceValue={force.forceValue}
          />
        ))}
      </group>
    </group>
  )
}

export default GraphSchema3D
