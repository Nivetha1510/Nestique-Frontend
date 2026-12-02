// An empty room fills itself as you scroll. A video set in the admin panel is shown first, then
// room photos; otherwise a 3D room, where a style switch swaps every piece and a tap buys it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMotionValueEvent, useScroll } from 'framer-motion'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Furniture, GLGuard, Lights } from './Three'
import { inr, reduceMotion } from '../api'
import { useStore } from '../store'
import PhotoRoom from '../components/PhotoRoom'
import VideoRoom from '../components/VideoRoom'
import { defaultStyle } from '../components/roomParts'

const SLOTS = {
  sofa: [[0, 0, -1.55], 0], bed: [[0, 0, -1.2], 0], coffee_table: [[0, 0, 0.35], 0], dining_table: [[0, 0, 0.3], 0],
  armchair: [[-2.25, 0, 0.15], 0.8], chair: [[2.1, 0, 0.6], -0.7], desk: [[2.3, 0, -1.75], 0],
  lamp: [[2.45, 0, -1.6], 0], bookshelf: [[-2.75, 0, -1.9], 0], plant: [[2.55, 0, 1.0], 0],
}
const SPARE = [[-1.5, 0, 1.4], [1.5, 0, 1.5], [-3, 0, 1.2]]
const ease = (x) => { const t = Math.min(Math.max(x, 0), 1); return t * t * (3 - 2 * t) }

export function parsePieces(text, products) {
  const used = new Set()
  let spare = 0
  return (text || '').split(',').map((s) => s.trim()).filter(Boolean).map((entry) => {
    const [slug, color] = entry.split(':').map((x) => x.trim())
    const p = products.find((x) => x.slug === slug)
    if (!p) return null
    let slot = SLOTS[p.shape]
    if (!slot || used.has(p.shape)) slot = [SPARE[spare++ % SPARE.length], 0]
    used.add(p.shape)
    return { product: p, color: p.colors.includes(color) ? color : p.colors[0], pos: slot[0], rot: slot[1] }
  }).filter(Boolean)
}

function Piece({ piece, index, total, progress, since, onPick, picked }) {
  const ref = useRef()
  useFrame(() => {
    const start = 0.05 + (index / total) * 0.6
    const byScroll = reduceMotion() ? 1 : ease((progress.get() - start) / 0.12)
    const byTime = ease((performance.now() / 1000 - since.current - index * 0.12) / 0.5)
    const k = Math.min(byScroll, byTime)
    ref.current.position.y = (1 - k) * 2.6
    ref.current.scale.setScalar((0.6 + 0.4 * k) * 0.72)
    ref.current.visible = k > 0.01
  })
  return (
    <group ref={ref} position={piece.pos} rotation={[0, piece.rot, 0]}
      onClick={(e) => { e.stopPropagation(); onPick(piece) }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}>
      <Furniture shape={piece.product.shape} color={piece.color} />
      {picked && <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.05, 1.15, 48]} /><meshBasicMaterial color="#c2a060" /></mesh>}
    </group>
  )
}

function Room({ style }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[7.6, 5.6]} /><meshStandardMaterial color={style.floor || '#b9a184'} /></mesh>
      <mesh position={[0, 1.6, -2.8]}><boxGeometry args={[7.6, 3.2, 0.1]} /><meshStandardMaterial color={style.wall || '#e9e4da'} /></mesh>
      <mesh position={[-3.8, 1.6, 0]}><boxGeometry args={[0.1, 3.2, 5.6]} /><meshStandardMaterial color={style.wall || '#e9e4da'} /></mesh>
      <mesh position={[0, 0.01, -0.3]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.9, 64]} /><meshStandardMaterial color="#efe6d6" /></mesh>
      {[[-0.55, 0.9], [0.55, 0.7]].map(([x, h], i) => (
        <group key={i} position={[x, 2.15, -2.72]}>
          <mesh><boxGeometry args={[0.8, h, 0.05]} /><meshStandardMaterial color="#b99650" /></mesh>
          <mesh position={[0, 0, 0.03]}><boxGeometry args={[0.68, h - 0.12, 0.02]} /><meshStandardMaterial color={style.art || '#26262a'} /></mesh>
        </group>
      ))}
    </group>
  )
}

function Scene({ style, pieces, progress, since, onPick, picked }) {
  const aspect = useThree((s) => s.size.width / s.size.height)
  return (
    <group scale={Math.min(1, aspect / 1.45)} position={[0, 0, 0]}>
      <Room style={style} />
      {pieces.map((pc, i) => (
        <Piece key={pc.product.id + pc.color} piece={pc} index={i} total={pieces.length} progress={progress} since={since}
          onPick={onPick} picked={picked?.product.id === pc.product.id} />
      ))}
    </group>
  )
}

export default function FurnishRoom({ c }) {
  const styles = c.styles?.length ? c.styles : [{ name: 'Default', products: '' }]
  // photo mode needs the empty room and a photo for every style
  const photos = c.empty_image && styles.every((s) => s.image) ? [c.empty_image, ...styles.map((s) => s.image)].join() : ''
  const [broken, setBroken] = useState({}) // files that failed to load
  const shared = { c, styles, parse: parsePieces }
  if (c.video && c.video !== broken.video) return <VideoRoom {...shared} onError={() => setBroken((b) => ({ ...b, video: c.video }))} />
  if (photos && photos !== broken.photos) return <PhotoRoom {...shared} onError={() => setBroken((b) => ({ ...b, photos }))} />
  return <Room3D c={c} styles={styles} />
}

function Room3D({ c, styles }) {
  const { products, addToCart } = useStore()
  const [si, setSi] = useState(() => defaultStyle(c, styles))
  const [picked, setPicked] = useState(null)
  const [filled, setFilled] = useState(0)
  const since = useRef(0)
  const ref = useRef()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const style = styles[Math.min(si, styles.length - 1)]
  const pieces = useMemo(() => parsePieces(style.products, products), [style, products])
  useMotionValueEvent(scrollYProgress, 'change', (p) => setFilled(p))
  useEffect(() => { setPicked(null) }, [si])
  const choose = (i) => { since.current = performance.now() / 1000; setSi(i) }
  const pick = picked && pieces.find((x) => x.product.id === picked.product.id)

  return (
    <section ref={ref} className="furnish">
      <div className="furnish-stick">
        <header>
          <div><p className="kicker">{c.kicker}</p><h2>{c.title} <em>{c.accent}</em></h2><p className="muted">{c.text}</p></div>
          <div className="switch" role="tablist" aria-label="Room style">
            {styles.map((s, i) => (
              <button key={s.name + i} role="tab" aria-selected={i === si} className={i === si ? 'on' : ''} onClick={() => choose(i)}>{s.name}</button>
            ))}
          </div>
        </header>
        <div className="furnish-canvas">
          <GLGuard>
            <Canvas camera={{ position: [0, 3.5, 7.4], fov: 42 }} dpr={[1, 1.5]} onCreated={({ camera }) => camera.lookAt(0, 0.7, -0.6)}
              onPointerMissed={() => setPicked(null)}>
              <Lights />
              <Scene style={style} pieces={pieces} progress={scrollYProgress} since={since} onPick={setPicked} picked={pick} />
            </Canvas>
          </GLGuard>
          {filled < 0.08 && <p className="scroll-hint">Scroll to furnish ↓</p>}
          <AnimatePresence>
            {pick && (
              <motion.div className="pick-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
                <button className="x" aria-label="Close" onClick={() => setPicked(null)}>×</button>
                <p className="kicker">{style.name} look</p>
                <h3>{pick.product.name}</h3>
                <p>{pick.color} · <b>{inr(pick.product.sale_price)}</b>
                  {pick.product.offer_percent > 0 && <s className="muted"> {inr(pick.product.price)}</s>}</p>
                <div className="row-btns">
                  <button className="btn small" onClick={() => addToCart(pick.product.id, pick.color)}>Add to cart</button>
                  <Link className="link" to={`/product/${pick.product.slug}`}>View details →</Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
