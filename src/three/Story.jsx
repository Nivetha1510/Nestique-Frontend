// Scroll-driven 3D: the sofa is built from timber, or opened into layers. Text comes from the admin panel.
// Either story plays a video instead when one is set; the 3D scene is the fallback.
import { useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMotionValueEvent, useScroll } from 'framer-motion'
import { GLGuard, Lights, Part } from './Three'
import { COLORS } from './shapes'
import VideoStory from '../components/VideoStory'

const wood = '#a8713f'
const b = (s, p, c, r) => ({ t: 'box', s, p, c, r })
const PARTS = [
  [...[-0.4, 0.4].map((z) => b([2.7, 0.12, 0.12], [0, 0.3, z], wood)),
    ...[-1.3, 0, 1.3].map((x) => b([0.12, 0.12, 0.9], [x, 0.3, 0], wood)),
    ...[-1.3, 1.3].map((x) => b([0.12, 0.8, 0.12], [x, 0.7, -0.4], wood)),
    b([2.7, 0.12, 0.12], [0, 1.1, -0.4], wood),
    ...[-1.2, 1.2].flatMap((x) => [-0.35, 0.35].map((z) => ({ t: 'cyl', s: [0.07, 0.04, 0.24], p: [x, 0.12, z], c: wood })))],
  [...[-1, -0.5, 0, 0.5, 1].map((x) => b([0.16, 0.03, 0.86], [x, 0.39, 0], '#2f6b4f')),
    ...[-0.22, 0.22].map((z) => b([2.55, 0.03, 0.14], [0, 0.41, z], '#255640'))],
  [...[-0.77, 0, 0.77].map((x) => b([0.7, 0.2, 0.78], [x, 0.54, 0.05], '#9fd0e6')),
    ...[-0.77, 0, 0.77].map((x) => b([0.7, 0.5, 0.16], [x, 0.98, -0.3], '#f1e3bd'))],
  [...[-0.77, 0, 0.77].map((x) => b([0.75, 0.24, 0.86], [x, 0.58, 0.07], COLORS.beige)),
    ...[-0.77, 0, 0.77].map((x) => b([0.75, 0.62, 0.24], [x, 1, -0.33], COLORS.beige)),
    ...[-1.38, 1.38].map((x) => b([0.24, 0.66, 1.04], [x, 0.62, 0], COLORS.beige))],
]
const ease = (x) => { const t = Math.min(Math.max(x, 0), 1); return t * t * (3 - 2 * t) }

function Rig({ progress, mode }) {
  const group = useRef()
  const layers = useRef([])
  const aspect = useThree((s) => s.size.width / s.size.height)
  useFrame(() => {
    const p = progress.get()
    group.current.rotation.y = -0.5 + p * 0.9
    group.current.scale.setScalar(Math.min(1, aspect / 1.3))
    layers.current.forEach((layer, i) => {
      if (!layer) return
      if (mode === 'build') {
        const k = i === 0 ? 1 : ease((p - (i - 1) * 0.28) / 0.28)
        layer.position.y += ((1 - k) * 3 - layer.position.y) * 0.15
        layer.visible = k > 0.01
      } else {
        const k = ease(p * 1.5)
        layer.position.y += (i * 0.55 * k - 0.6 * k - layer.position.y) * 0.15
      }
    })
  })
  return (
    <group ref={group}>
      {PARTS.map((parts, i) => (
        <group key={i} ref={(el) => (layers.current[i] = el)}>{parts.map((part, j) => <Part key={j} {...part} />)}</group>
      ))}
    </group>
  )
}

export default function Story({ mode, c }) {
  const [broken, setBroken] = useState('')
  if (c.video && c.video !== broken) return <VideoStory mode={mode} c={c} onError={() => setBroken(c.video)} />
  return <Story3D mode={mode} c={c} />
}

function Story3D({ mode, c }) {
  const ref = useRef()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [step, setStep] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (p) => setStep(Math.min(3, Math.floor(p * 4))))
  const layers = c.layers || []
  return (
    <section ref={ref} className={`story ${mode}`}>
      <div className="story-stick">
        <header><p className="kicker">{c.kicker}</p><h2>{c.title} <em>{c.accent}</em></h2></header>
        <div className="story-canvas">
          <GLGuard>
            <Canvas camera={{ position: [0, 2.2, 5.4], fov: 38 }} dpr={[1, 1.5]} onCreated={({ camera }) => camera.lookAt(0, 0.7, 0)}>
              <Lights />
              <Rig progress={scrollYProgress} mode={mode} />
            </Canvas>
          </GLGuard>
        </div>
        <ol>
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className={i === step ? 'on' : ''}><b>{layers[i]?.name}</b><span>{layers[i]?.text}</span></li>
          ))}
        </ol>
      </div>
    </section>
  )
}
