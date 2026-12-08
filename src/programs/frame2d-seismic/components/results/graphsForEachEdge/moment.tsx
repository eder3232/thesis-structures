// Antes importaba el store de frame2d: mostraba datos de otro programa e ignoraba el caso.
import { atomGetGraphMoment } from "../../../store/graphs/locals/moment/graphMoment";
import { ICasesType } from "../../../interfaces/results";
import { IDiagramData } from "@/programs/frame2d/store/graphics/shear/computeShear";
import { Box, Html, Line, OrthographicCamera, Sphere } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useAtom } from "jotai";
import { useState } from "react";
import { ICoordinate3D } from "../../../../armor2d/interfaces/utils";

interface ShearProps {
  edge: string;
  caseAnalysis: ICasesType;
}

const Shear = ({ caseAnalysis, edge }: ShearProps) => {
  const [graph] = useAtom(atomGetGraphMoment);

  const currentDiagram = graph.cases[caseAnalysis].diagrams.find(
    (diagram) => diagram.edgeId === edge,
  );

  if (graph.status !== "ok" || currentDiagram === undefined) return null;

  // console.log(graph)
  return (
    <div className="h-40 w-80 bg-primary/10 md:h-[350px] md:w-[700px]">
      <Canvas camera={{ position: [0, 0, 5], up: [0, 0, 1] }}>
        <ambientLight intensity={1} />
        <Content diagram={currentDiagram} />
      </Canvas>
    </div>
  );
};

interface IContentProps {
  diagram: IDiagramData;
}

interface IPointWithTooltip {
  coordinate3D: ICoordinate3D;
  value: number;
}

const Content = ({ diagram }: IContentProps) => {
  const { size, viewport } = useThree();

  const aspect = size.width / size.height;

  const minX = Math.min(...diagram.data.map((p) => p.x));
  const maxX = Math.max(...diagram.data.map((p) => p.x));
  const minY = Math.min(...diagram.data.map((p) => p.y));
  const maxY = Math.max(...diagram.data.map((p) => p.y));

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const width = maxX - minX;
  const height = maxY - minY;

  const maxReferencialValue = Math.max(width, height);

  const zoom =
    Math.min(size.width / (width * aspect), size.height / height) * 1.5;

  const sphereSize = maxReferencialValue / 50;
  const textHeight = maxReferencialValue / 20;

  const firstX = diagram?.data[0].x || 0;
  const lastX = diagram?.data.at(-1)?.x || 0;

  const step = diagram?.step || 0;

  const pointsWithData: IPointWithTooltip[] =
    diagram?.data.map((e) => {
      return {
        coordinate3D: [e.x, e.y, 0],
        value: e.value,
      };
    }) || [];

  return (
    <group>
      <OrthographicCamera
        position={[centerX, centerY, 1000]}
        zoom={zoom}
        makeDefault
        far={1000}
        near={1}
      />

      {/* Dibujar un punto al inicio y un punto al final de las coordenadas de la viga */}
      <Sphere args={[sphereSize, 32, 32]} position={[firstX, 0, 0]}>
        <meshBasicMaterial color="black" />
      </Sphere>

      <Sphere args={[sphereSize, 32, 32]} position={[lastX, 0, 0]}>
        <meshBasicMaterial color="black" />
      </Sphere>

      <Line
        points={[
          [firstX, 0, 0],
          [lastX, 0, 0],
        ]}
        lineWidth={2}
        color={"black"}
      />

      <PointsWithTooltip
        points={pointsWithData}
        textHeight={textHeight}
        sphereSize={sphereSize}
        step={step}
      />

      <group>
        {diagram &&
          diagram.data.map((e, index) => (
            <Box
              key={index}
              args={[diagram.step, Math.abs(e.y), 1]}
              position={[e.x, e.y / 2, 0]}
              scale={[e.y / 2 < 0 ? -1 : 1, 1, 1]}
            >
              <meshBasicMaterial color="red" transparent opacity={0.5} />
            </Box>
          ))}
      </group>
    </group>
  );
};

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
            whiteSpace: "nowrap",
            pointerEvents: "none",
          }}
        >
          {hoveredPoint.info}
        </Html>
      )}
    </group>
  );
};

export default Shear;
