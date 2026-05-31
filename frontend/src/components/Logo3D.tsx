import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function Logo3D() {
  const meshRef = useRef<THREE.Mesh>(null)
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.2
    }
  })

  return (
    <group>
      <mesh ref={meshRef}>
        <boxGeometry args={[1.2, 0.4, 0.1]} />
        <meshStandardMaterial
          color="#0a0a0f"
          emissive="#00d4aa"
          emissiveIntensity={0.15}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>
      {/* H accent bar */}
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[0.08, 0.35, 0.02]} />
        <meshStandardMaterial
          color="#00d4aa"
          emissive="#00d4aa"
          emissiveIntensity={0.5}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
    </group>
  )
}
