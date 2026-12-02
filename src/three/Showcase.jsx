// A turning ring of product photos, built with CSS 3D and Framer Motion.
// Hover pauses it, dragging turns it, click opens the product.
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { animate, motion, useAnimationFrame, useMotionValue, useReducedMotion } from 'framer-motion'
import { inr } from '../api'

const SPEED = 0.008 // degrees per millisecond

// featured products with photos, taking one category at a time so the picture looks varied
export function pickShowcase(products, max = 10) {
  const seen = new Set()
  const groups = new Map()
  products.filter((p) => p.featured && p.images?.length).forEach((p) => {
    if (seen.has(p.images[0].url)) return // two products can share a sample photo
    seen.add(p.images[0].url)
    groups.set(p.category_slug, [...(groups.get(p.category_slug) || []), p])
  })
  const lists = [...groups.values()]
  const out = []
  for (let i = 0; out.length < max && lists.some((l) => l[i]); i++) {
    lists.forEach((l) => { if (l[i] && out.length < max) out.push(l[i]) })
  }
  return out
}

// the products in the "Featured" grid: one category at a time, no repeated photos, full rows of four
export function featuredGrid(products, limit) {
  const picked = pickShowcase(products, limit || 8)
  return picked.slice(0, picked.length - (picked.length % 4) || picked.length)
}

// the turning gallery. c.source: "new" (default), "category" (c.category) or "featured".
// It never repeats a product or photo from `shown`, nor shows one photo twice.
export function pickGallery(products, c, shown = [], max = 10) {
  const ids = new Set(shown.map((p) => p.id))
  const photos = new Set(shown.map((p) => p.images?.[0]?.url))
  const free = products.filter((p) => p.images?.length && !ids.has(p.id) && !photos.has(p.images[0].url))
  if (c.source === 'featured') return pickShowcase(free, max)
  const list = c.source === 'category' ? free.filter((p) => p.category_slug === c.category) : free
  return [...list].sort((a, b) => b.id - a.id) // newest first
    .filter((p) => { const url = p.images?.[0]?.url; if (photos.has(url)) return false; photos.add(url); return true })
    .slice(0, max)
}

function Piece({ p }) {
  return (
    <>
      <img src={p.images[0].url} alt={p.images[0].alt || p.name} draggable={false} />
      <span className="ring-name"><b>{p.name}</b><small>{inr(p.sale_price)}</small></span>
    </>
  )
}

function Ring({ items }) {
  const turn = useMotionValue(0)
  const hover = useRef(false)
  const focus = useRef(false)
  const dragging = useRef(false)
  const dragged = useRef(false)
  const glide = useRef(null)
  const step = 360 / items.length

  const stop = () => { glide.current?.stop(); glide.current = null }
  const glideTo = (to) => {
    stop()
    glide.current = animate(turn, to, { duration: 0.8, ease: [0.22, 1, 0.36, 1], onComplete: () => { glide.current = null } })
  }
  useEffect(() => stop, [])
  useAnimationFrame((_, dt) => {
    if (hover.current || focus.current || dragging.current || glide.current) return
    turn.set(turn.get() - Math.min(dt, 50) * SPEED)
  })

  const bringToFront = (e, i) => {
    if (!e.target.matches(':focus-visible')) return // keyboard only
    focus.current = true
    const from = turn.get()
    const gap = ((((-i * step - from) % 360) + 540) % 360) - 180 // shortest way round
    glideTo(from + gap)
  }

  return (
    <motion.div className="ring-stage" style={{ '--k': 0.58 / Math.tan(Math.PI / Math.max(items.length, 6)) }}
      onPointerDown={() => { dragged.current = false; stop() }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') hover.current = true }}
      onPointerLeave={() => { hover.current = false }}
      onPanStart={() => { dragging.current = true; dragged.current = true; stop() }}
      onPan={(_, info) => turn.set(turn.get() + info.delta.x * 0.25)}
      onPanEnd={(_, info) => { dragging.current = false; glideTo(turn.get() + info.velocity.x * 0.05) }}>
      <div className="ring-depth">
        <motion.div className="ring" style={{ rotateY: turn }}>
          {items.map((p, i) => (
            <Link key={p.id} to={`/product/${p.slug}`} className="ring-card" style={{ '--a': `${i * step}deg` }} draggable={false}
              onFocus={(e) => bringToFront(e, i)} onBlur={() => { focus.current = false }}
              // a drag must not open the product; e.detail is 0 for keyboard "clicks"
              onClick={(e) => { if (dragged.current && e.detail) e.preventDefault() }}>
              <Piece p={p} />
            </Link>
          ))}
        </motion.div>
      </div>
    </motion.div>
  )
}

export default function Showcase({ items, hint }) {
  const reduce = useReducedMotion()
  if (!items.length) return null
  if (reduce) {
    return (
      <div className="ring-row" role="group" aria-label="Product gallery">
        {items.map((p) => <Link key={p.id} to={`/product/${p.slug}`} className="ring-card"><Piece p={p} /></Link>)}
      </div>
    )
  }
  return (
    <>
      <Ring items={items} />
      {hint && <p className="muted-light small center">{hint}</p>}
    </>
  )
}
