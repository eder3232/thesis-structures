'use client'

import { useState } from 'react'
import { edges1 } from './data/exampleNode1'
import { Frame2D } from './logic/frame2D'

const Frame2DComponent = () => {
  const [data, setData] = useState('asdf')
  const frame1 = new Frame2D(edges1.getData())
  console.log('asdf')
  frame1.generateLocals()
  frame1.generateDataArray()
  frame1.generateOrderOFDOF({ isRestrictedAbove: false })
  frame1.generateDOFPointerInDataArray()
  frame1.buildGlobal()
  frame1.buildForces()
  console.table(frame1.buildForcesFixedEndMoments())
  frame1.buildDisplacements()
  frame1.splitGlobal()
  console.table(frame1.solveDisplacements().uuSolved)
  console.table(frame1.solveForces())

  return <div>Frame2D</div>
}

export default Frame2DComponent
