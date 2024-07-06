import React, { useRef } from 'react'
import { Canvas, useFrame, ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { Mesh } from 'three'

interface BillboardTextProps {
  children: React.ReactNode
  position?: [number, number, number]
  fontSize?: number
  color?: string
}

const BillboardText: React.FC<BillboardTextProps> = ({
  children,
  ...props
}) => {
  const textRef = useRef<Mesh>(null)

  useFrame(({ camera }) => {
    if (textRef.current) {
      textRef.current.lookAt(camera.position)
    }
  })

  return (
    <Text ref={textRef} {...props}>
      {children}
    </Text>
  )
}

export default BillboardText
