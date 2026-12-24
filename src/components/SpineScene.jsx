import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function Vertebrae() {
  const group = useRef()

  useFrame(({ pointer, clock }) => {
    if (!group.current) return
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, pointer.x * 0.16, 2, 1 / 60)
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -pointer.y * 0.11, 2, 1 / 60)
    group.current.position.y = Math.sin(clock.elapsedTime * 0.4) * 0.04
  })

  return (
    <group ref={group}>
      {Array.from({ length: 19 }, (_, index) => {
        const progress = index / 18
        const y = 2.45 - progress * 4.9
        const x = Math.sin(progress * Math.PI * 2.1) * 0.32
        const z = Math.cos(progress * Math.PI * 2.1) * 0.1
        const scale = 0.105 + Math.sin(progress * Math.PI) * 0.055
        return <mesh key={index} position={[x, y, z]} scale={scale}><sphereGeometry args={[1, 24, 24]} /><meshStandardMaterial color="#B7CBDA" roughness={0.38} metalness={0.04} /></mesh>
      })}
      <mesh position={[0, 0, -0.18]}><torusGeometry args={[1.1, 0.008, 8, 120]} /><meshBasicMaterial color="#4F7492" transparent opacity={0.25} /></mesh>
    </group>
  )
}

export default function SpineScene() {
  const [visible, setVisible] = useState(true)
  const shell = useRef(null)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 })
    if (shell.current) observer.observe(shell.current)
    return () => observer.disconnect()
  }, [])

  return <div className="spine-canvas-shell" ref={shell} aria-hidden="true"><Canvas className="spine-canvas" camera={{ position: [0, 0, 7.4], fov: 34 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }} frameloop={visible ? 'always' : 'never'}><ambientLight intensity={1.65} /><directionalLight position={[3, 4, 5]} intensity={2.2} color="#FAF6EF" /><directionalLight position={[-3, -2, 3]} intensity={0.5} color="#4F7492" /><Vertebrae /></Canvas></div>
}
