import { Component, useEffect, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { COLORS, partsFor } from './shapes'
import { reduceMotion } from '../api'
import { isFabric, materialsOf } from './useModel'

// If WebGL fails (old device, blocked GPU), show a message instead of a blank page.
export class GLGuard extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <div className="gl-fallback">{this.props.fallback || '3D view is not available on this device.'}</div> : this.props.children
  }
}

export function Part({ t, s, p, c, r }) {
  const material = <meshStandardMaterial color={c} roughness={0.75} />
  if (t === 'box') {
    return (
      <RoundedBox args={s} radius={Math.min(...s) * 0.22} smoothness={3} position={p} rotation={r} castShadow>
        {material}
      </RoundedBox>
    )
  }
  return (
    <mesh position={p} rotation={r} castShadow>
      {t === 'cyl' ? <cylinderGeometry args={[...s, 32]} /> : <sphereGeometry args={[s[0], 24, 24]} />}
      {material}
    </mesh>
  )
}

export function Furniture({ shape, color, ...props }) {
  return <group {...props}>{partsFor(shape, color).map((part, i) => <Part key={i} {...part} />)}</group>
}

// an uploaded model, standing on the floor in the middle; only upholstery takes the chosen colour
function Model({ model, color }) {
  const { copy, tinted } = useMemo(() => {
    const scene = model.scene.clone(true)
    const made = new Map()
    if (color) {
      const tint = new THREE.Color(COLORS[color] || color)
      scene.traverse((o) => {
        if (!o.isMesh) return
        const paint = (m) => {
          if (!isFabric(o, m, scene)) return m
          if (!made.has(m)) {
            const n = m.clone()
            n.color = tint.clone()
            n.map = null // a coloured texture would distort the swatch colour; the weave (normal map) stays
            n.vertexColors = false
            made.set(m, n)
          }
          return made.get(m)
        }
        o.material = Array.isArray(o.material) ? o.material.map(paint) : paint(materialsOf(o)[0])
      })
    }
    return { copy: scene, tinted: made }
  }, [model.scene, color])
  useEffect(() => () => tinted.forEach((m) => m.dispose()), [tinted])
  return (
    <group scale={model.scale}>
      <group position={model.offset}><primitive object={copy} /></group>
    </group>
  )
}

export const Lights = () => (
  <>
    <ambientLight intensity={0.9} />
    <hemisphereLight args={['#fff4e0', '#3a2c20', 0.8]} />
    <directionalLight position={[4, 6, 4]} intensity={1.8} />
    <directionalLight position={[-5, 3, -3]} intensity={0.6} color="#ffd9a8" />
  </>
)

// model: the result of useModel(); the built-in shape is drawn when there is no model or it failed
export function Viewer({ shape, color, model = { status: 'none' }, spin = true, zoom = true }) {
  const ready = model.status === 'ready'
  return (
    <>
      <GLGuard>
        <Canvas camera={{ position: [3, 2.4, 4.2], fov: 40 }} dpr={[1, 1.75]}>
          <Lights />
          {ready && <Model model={model} color={color} />}
          {(model.status === 'none' || model.status === 'failed') && <Furniture shape={shape} color={color} />}
          <ContactShadows opacity={0.45} scale={8} blur={2.5} far={3} />
          <OrbitControls target={[0, ready ? model.height / 2 : 0.8, 0]} autoRotate={spin && !reduceMotion()} autoRotateSpeed={1.2}
            enablePan={false} enableZoom={zoom} minDistance={2.5} maxDistance={8} maxPolarAngle={Math.PI / 2.05} />
        </Canvas>
      </GLGuard>
      {model.status === 'loading' && <div className="model-loading" role="status" aria-label="Loading 3D model"><div className="loader" /></div>}
    </>
  )
}
