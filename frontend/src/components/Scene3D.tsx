import { useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { Float, Sphere } from '@react-three/drei'
import * as THREE from 'three'

function FloatingOrb({ position, color, scale = 1 }: { position: [number, number, number]; color: string; scale?: number }) {
  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
      <Sphere args={[1 * scale, 32, 32]} position={position}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.2}
          roughness={0.6}
          metalness={0.4}
        />
      </Sphere>
    </Float>
  )
}

function ParticleField() {
  const count = 400
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const accent = new THREE.Color('#00d4aa')
  const dim = new THREE.Color('#00a885')
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 25
    positions[i * 3 + 1] = (Math.random() - 0.5) * 25
    positions[i * 3 + 2] = (Math.random() - 0.5) * 25
    const c = Math.random() > 0.5 ? accent : dim
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.025}
        vertexColors
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  )
}

function GlowRing() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]}>
      <ringGeometry args={[4, 6, 64]} />
      <meshBasicMaterial
        color="#00d4aa"
        transparent
        opacity={0.05}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

export default function Scene3D() {
  return (
    <div className="fixed inset-0 -z-10 bg-hiresense-darker">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 50 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#050508']} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[10, 10, 5]} intensity={0.4} />
        <pointLight position={[-8, 4, 4]} color="#00d4aa" intensity={0.4} />
        <pointLight position={[8, -4, 4]} color="#00a885" intensity={0.3} />
        <pointLight position={[0, 0, 8]} color="#00d4aa" intensity={0.2} />
        <FloatingOrb position={[-4, 2, -5]} color="#00d4aa" scale={0.5} />
        <FloatingOrb position={[4, -2, -6]} color="#00a885" scale={0.35} />
        <FloatingOrb position={[-2, -3, -4]} color="#006655" scale={0.25} />
        <FloatingOrb position={[3, 1, -7]} color="#00d4aa" scale={0.2} />
        <ParticleField />
        <GlowRing />
      </Canvas>
    </div>
  )
}
