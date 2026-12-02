// Loads a product's .glb model and works out how to show it.
import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const SIZE = 3 // every model is scaled so that its diagonal is this long
const FABRIC = /fabric|cushion|seat|cloth|upholstery/i
const HARD = /wood|metal|steel|brass|chrome|iron|oak|walnut|teak/i
const PART = /leg|frame/i // a "seat frame" or "seat leg" mesh is not upholstery

// should a colour swatch change this surface? decided from material and mesh names only
export function isFabric(mesh, material, root) {
  if (HARD.test(material.name)) return false
  if (FABRIC.test(material.name)) return true
  const names = [mesh.name]
  // a mesh with several materials is loaded as a group that carries the mesh's name
  const group = mesh.parent
  if (group && group !== root && group.isGroup && group.children.every((c) => c.isMesh)) names.push(group.name)
  return names.some((n) => FABRIC.test(n) && !HARD.test(n) && !PART.test(n))
}

export const materialsOf = (mesh) => (Array.isArray(mesh.material) ? mesh.material : [mesh.material])

// count the upholstery surfaces and find the scale and position that centre the model on the floor
function describe(scene) {
  let fabric = 0
  scene.traverse((o) => { if (o.isMesh) fabric += materialsOf(o).filter((m) => isFabric(o, m, scene)).length })
  scene.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(scene)
  const size = box.getSize(new THREE.Vector3())
  if (box.isEmpty() || !(size.length() > 0)) throw new Error('The model has nothing to show')
  const centre = box.getCenter(new THREE.Vector3())
  const scale = SIZE / size.length()
  return { scene, fabric, scale, offset: [-centre.x, -box.min.y, -centre.z], height: size.y * scale }
}

let loader
const cache = new Map()
function load(url) {
  if (!loader) {
    loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)
    // the decoder is part of the build and is only downloaded for a Draco-compressed model
    loader.setDRACOLoader(new DRACOLoader())
  }
  if (!cache.has(url)) {
    cache.set(url, loader.loadAsync(url).then((g) => describe(g.scene)).catch((e) => { cache.delete(url); throw e }))
  }
  return cache.get(url)
}

// status: 'none' (no model set), 'loading', 'ready' or 'failed'
export function useModel(url) {
  const [state, setState] = useState({ url: '' })
  useEffect(() => {
    if (!url) return undefined
    let live = true
    load(url).then(
      (model) => { if (live) setState({ url, status: 'ready', ...model }) },
      () => { if (live) setState({ url, status: 'failed' }) },
    )
    return () => { live = false }
  }, [url])
  if (!url) return { status: 'none' }
  return state.url === url ? state : { status: 'loading' }
}
