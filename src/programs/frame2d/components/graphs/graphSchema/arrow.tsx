import { Cone, Cylinder, Text3D, useFont } from "@react-three/drei";

interface Props {
  applicationPoint: [number, number, number];
  directorCosines: [number, number, number];
  arrowSize: number;
  sphereSize: number;
  forceValue: number;
}

const Arrow = ({
  applicationPoint,
  directorCosines,
  arrowSize,
  sphereSize,
  forceValue,
}: Props) => {
  const font2 = useFont("/font/Anta_Regular.json");
  const cylinderHeight = arrowSize * 0.7;
  const cylinderWidth = arrowSize * 0.025;
  const coneHeight = arrowSize * 0.3;
  const coneWidth = arrowSize * 0.1;

  const textHeight = arrowSize * 0.15;
  const textOffset = arrowSize * 0.25;

  return (
    <group
      rotation={[
        (directorCosines[0] * Math.PI) / 180,
        (directorCosines[1] * Math.PI) / 180,
        (directorCosines[2] * Math.PI) / 180,
      ]}
      position={[applicationPoint[0], applicationPoint[1], applicationPoint[2]]}
    >
      <Cylinder
        args={[cylinderWidth, cylinderWidth, cylinderHeight]}
        position={[0, -cylinderHeight / 2 - coneHeight - sphereSize, 0]}
      >
        <meshBasicMaterial color="blue" />
      </Cylinder>

      <Cone
        args={[coneWidth, coneHeight]}
        position={[0, -coneHeight / 2 - sphereSize, 0]}
      >
        <meshBasicMaterial color="blue" />
      </Cone>

      <Text3D
        size={textHeight}
        font={font2.data}
        position={[
          -textOffset,
          -cylinderHeight / 2 - coneHeight - sphereSize,
          0,
        ]}
        rotation={[
          (directorCosines[0] * Math.PI) / 180,
          (directorCosines[1] * Math.PI) / 180,
          -(directorCosines[2] * Math.PI) / 180,
        ]}
      >
        {forceValue.toFixed(2)}
        <meshNormalMaterial />
      </Text3D>
    </group>
  );
};

export default Arrow;
