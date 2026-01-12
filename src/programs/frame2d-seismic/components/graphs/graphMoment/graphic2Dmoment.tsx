import {
  Box,
  Cylinder,
  Line,
  Html,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
  Sphere,
  Text3D,
  useFont,
} from "@react-three/drei";
import { useState, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useAtom } from "jotai";
import { atomGetGraphMoment } from "../../../store/graphs/global/moment/graphMoment";

import { ICoordinate3D } from "../../../interfaces/utils";
import { IDiagramData } from "../../../store/graphs/global/moment/computeMoment";
import { ICasesType } from "@/programs/frame2d-seismic/interfaces/results";

interface Props {
  caseType: ICasesType;
}

const Graphic2DMoment = ({ caseType }: Props) => {
  const [graph] = useAtom(atomGetGraphMoment);

  if (graph.status !== "ok") return null;

  // console.log(graph)
  return (
    <div className="h-80 w-80 bg-primary/10 md:h-[500px] md:w-[500px]">
      <Canvas camera={{ position: [0, 0, 5], up: [0, 0, 1] }}>
        <ambientLight intensity={1} />
        <Content
          points={graph.cases[caseType].points}
          lines={graph.cases[caseType].lines}
          diagrams={graph.cases[caseType].diagrams}
        />
      </Canvas>
    </div>
  );
};

interface IContentProps {
  points: Array<{
    name: string;
    coordinates3d: [number, number, number];
  }>;
  lines: Array<{
    name: string;
    coordinates3dName: [number, number, number];
    coordinates3dFrom: [number, number, number];
    coordinates3dTo: [number, number, number];
  }>;
  diagrams: Array<IDiagramData>;
}

const Content = ({ lines, points, diagrams }: IContentProps) => {
  const { size, viewport } = useThree();
  const font2 = useFont("/font/Anta_Regular.json");

  const aspect = size.width / size.height;
  // const aspect = size.width / viewport.width
  const camera = useRef<any>();

  const minX = Math.min(...points.map((p) => p.coordinates3d[0]));
  const maxX = Math.max(...points.map((p) => p.coordinates3d[0]));
  const minY = Math.min(...points.map((p) => p.coordinates3d[1]));
  const maxY = Math.max(...points.map((p) => p.coordinates3d[1]));

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const width = maxX - minX;
  const height = maxY - minY;

  const maxReferencialValue = Math.max(width, height);

  const zoom =
    Math.min(size.width / (width * aspect), size.height / height) * 0.6;

  const sphereSize = maxReferencialValue / 50;

  const textHeight = maxReferencialValue / 20;

  // useFrame(() => {
  //   if (camera.current) {
  //     // Ajusta la posición y el tamaño de la cámara
  //     camera.current.position.set(centerX, centerY, 1000)
  //     camera.current.lookAt(centerX, centerY, 0)
  //     camera.current.zoom = zoom
  //     camera.current.updateProjectionMatrix()
  //     console.log('raa')
  //   }
  // })

  // console.log(diagrams);

  return (
    <group>
      <OrthographicCamera
        position={[centerX, centerY, 1000]}
        zoom={zoom}
        makeDefault
        far={1000}
        near={1}
      />

      <group>
        {lines.map((line, index) => (
          <group key={index}>
            <Text3D
              size={textHeight}
              font={font2.data}
              position={[
                line.coordinates3dName[0] + textHeight / 4,
                line.coordinates3dName[1] + textHeight / 4,
                0,
              ]}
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

        {points.map((point, index) => (
          <group key={index}>
            <Text3D
              size={textHeight}
              font={font2.data}
              position={[
                point.coordinates3d[0] + textHeight / 2,
                point.coordinates3d[1] + textHeight / 2,
                0,
              ]}
            >
              <meshBasicMaterial color="purple" />
              {point.name}
            </Text3D>
            <Sphere position={point.coordinates3d} args={[sphereSize]}>
              <meshBasicMaterial color="purple" />
            </Sphere>
          </group>
        ))}

        {diagrams.map((diagram, index) => {
          const step = diagram?.step || 0;
          const pointsWithData: IPointWithTooltip[] =
            diagram?.data.map((e) => {
              return {
                coordinate3D: [e.x, e.y, 0],
                value: e.value,
              };
            }) || [];
          return (
            <group
              key={index}
              position={[diagram.coordinates.i.x, diagram.coordinates.i.y, 0]}
              rotation={[0, 0, diagram.angle]}
            >
              {diagram.data.map((e, index) => (
                <Box
                  key={index}
                  args={[diagram.step, Math.abs(e.y), 1]}
                  position={[e.x, e.y / 2, 0]}
                  scale={[e.y / 2 < 0 ? -1 : 1, 1, 1]}
                >
                  <meshBasicMaterial color="red" transparent opacity={0.5} />
                </Box>
              ))}

              <PointsWithTooltip
                points={pointsWithData}
                textHeight={textHeight}
                sphereSize={sphereSize}
                step={step}
              />
            </group>
          );
        })}
      </group>
    </group>
  );
};

interface IPointWithTooltip {
  coordinate3D: ICoordinate3D;
  value: number;
}

const PointsWithTooltip = ({
  points,
  textHeight,
  sphereSize,
  step,
}: {
  points: IPointWithTooltip[];
  textHeight: number;
  sphereSize: number;
  step: number;
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<{
    position: [number, number, number];
    info: string;
  } | null>(null);

  return (
    <group>
      {points.map((point, index) => (
        <mesh
          key={index}
          position={[
            point.coordinate3D[0],
            point.coordinate3D[1] < 0
              ? point.coordinate3D[1] - 0.5 * step
              : point.coordinate3D[1] + 0.5 * step,
            0,
          ]}
          scale={[point.coordinate3D[1] / 2 < 0 ? -1 : 1, 1, 1]}
          onPointerOver={(e) =>
            setHoveredPoint({
              position: point.coordinate3D,
              info:
                "x: " +
                point.coordinate3D[0].toFixed(2) +
                ", valor: " +
                point.value.toFixed(2),
            })
          }
          onPointerOut={() => setHoveredPoint(null)}
        >
          {/* <sphereGeometry args={[sphereSize / 4, 16, 16]} /> */}
          <planeGeometry args={[step, step]} />
          <meshStandardMaterial color={index % 2 === 0 ? "red" : "blue"} />
        </mesh>
      ))}

      {hoveredPoint && (
        <Html
          position={hoveredPoint.position}
          zIndexRange={[10, 0]}
          style={{
            background: "rgba(0, 0, 0, 0.8)",
            color: "white",
            padding: "5px 10px",
            borderRadius: "4px",
            whiteSpace: "normal", // Permite que el texto haga saltos de línea
            pointerEvents: "none",
            maxWidth: "200px", // Limita el ancho del contenedor
            maxHeight: "150px", // Limita el alto del contenedor
            overflow: "auto", // Habilita desplazamiento si es necesario
            zIndex: 10,
          }}
        >
          {hoveredPoint.info}
        </Html>
      )}
    </group>
  );
};

export default Graphic2DMoment;
