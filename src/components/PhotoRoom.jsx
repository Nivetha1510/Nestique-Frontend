// Photo version of "furnish the room": scrolling wipes the furnished photo up over the empty one.
import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Edge, Furnished, RoomHeader, ShopLook, defaultStyle, useWipe } from './roomParts'

// the furnished room, uncovered from the floor upwards as the page scrolls
function ScrollReveal({ progress, children }) {
  const clipPath = useWipe(progress)
  return (
    <>
      <motion.div className="room-full" style={{ clipPath }}>{children}</motion.div>
      <Edge progress={progress} />
    </>
  )
}

export default function PhotoRoom({ c, styles, parse, onError }) {
  const reduce = useReducedMotion()
  const [si, setSi] = useState(() => defaultStyle(c, styles))
  const [started, setStarted] = useState(false)
  const root = useRef()
  const track = useRef()
  const near = useInView(root, { once: true, margin: '100% 0px' })
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const reveal = useTransform(scrollYProgress, [0.08, 0.75], [0, 1])
  useMotionValueEvent(scrollYProgress, 'change', (p) => setStarted(p >= 0.08))
  const selected = Math.min(si, styles.length - 1)
  const style = styles[selected]

  // load every photo early, so switching is instant and a missing file brings back the 3D room
  const urls = [c.empty_image, ...styles.map((s) => s.image)].join('\n')
  useEffect(() => {
    if (!near) return undefined
    let live = true
    urls.split('\n').forEach((src) => {
      const img = new Image()
      img.onerror = () => { if (live) onError() }
      img.src = src
    })
    return () => { live = false }
  }, [near, urls])

  return (
    <div ref={root}>
      <section ref={track} className={`room ${reduce ? 'still' : ''}`}>
        <div className="room-stick">
          <RoomHeader c={c} styles={styles} selected={selected} onSelect={setSi}
            hint={!reduce && <p className={`room-hint muted small ${started ? 'done' : ''}`}>Scroll to furnish ↓</p>} />
          <div className="room-stage">
            <figure className="room-frame">
              <img src={c.empty_image} alt="The room before furnishing" onError={onError} />
              {reduce ? <img src={style.image} alt={`${style.name} furnished room`} />
                : <ScrollReveal progress={reveal}><Furnished src={style.image} name={style.name} /></ScrollReveal>}
            </figure>
          </div>
        </div>
      </section>
      <ShopLook c={c} style={style} parse={parse} />
    </div>
  )
}
