// Product cards use still pictures rendered by one shared WebGL renderer,
// because browsers allow only a limited number of live 3D canvases.
import { useMemo } from 'react'
import * as THREE from 'three'
import { partsFor } from './shapes'

const cache = new Map()
let renderer

function render(shape, color) {
  renderer ||= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(480, 360)
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#fff4e0', '#3a2c20', 2))
  const sun = new THREE.DirectionalLight('#ffffff', 2)
  sun.position.set(4, 6, 4)
  scene.add(sun)
  const group = new THREE.Group()
  for (const { t, s, p, c, r } of partsFor(shape, color)) {
    const geo = t === 'box' ? new THREE.BoxGeometry(...s)
      : t === 'cyl' ? new THREE.CylinderGeometry(...s, 32) : new THREE.SphereGeometry(s[0], 24, 24)
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }))
    mesh.position.set(...p)
    if (r) mesh.rotation.set(...r)
    group.add(mesh)
  }
  scene.add(group)
  const sphere = new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere())
  const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.1, 100)
  camera.position.copy(sphere.center).addScaledVector(new THREE.Vector3(0.6, 0.4, 1).normalize(), sphere.radius * 3.7)
  camera.lookAt(sphere.center)
  renderer.render(scene, camera)
  const url = renderer.domElement.toDataURL()
  group.children.forEach((m) => { m.geometry.dispose(); m.material.dispose() })
  return url
}

export default function Thumb({ shape, color, alt }) {
  const src = useMemo(() => {
    const key = shape + color
    if (!cache.has(key)) {
      try { cache.set(key, render(shape, color)) } catch { return null }
    }
    return cache.get(key)
  }, [shape, color])
  return src ? <img className="thumb" src={src} alt={alt} /> : <div className="thumb" />
}
