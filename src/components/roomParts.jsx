// Parts shared by the photo and video versions of "furnish the room".
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { inr } from '../api'
import { useStore } from '../store'
import { ProductPicture } from './ui'

// the style chosen in the admin panel (Classic when left blank), otherwise the first one
export function defaultStyle(c, styles) {
  const wanted = (c.default_style || 'Classic').trim().toLowerCase()
  return Math.max(styles.findIndex((s) => s.name?.trim().toLowerCase() === wanted), 0)
}

// shows the bottom part of a picture: progress 0 = nothing, 1 = all of it
export const useWipe = (progress) => useTransform(progress, (v) => `inset(${(1 - v) * 100}% 0% 0% 0%)`)

// a thin band of light that travels along the wipe line and softens it
export function Edge({ progress }) {
  const top = useTransform(progress, (v) => `${(1 - v) * 100}%`)
  const visibility = useTransform(progress, (v) => (v > 0.002 && v < 0.998 ? 'visible' : 'hidden'))
  return <motion.span className="wipe-edge" style={{ top, visibility }} aria-hidden="true" />
}

// one furnished style; a newly chosen one wipes in over the one before it
function Layer({ src, alt, enter, onShown }) {
  const reduce = useReducedMotion()
  const progress = useMotionValue(enter && !reduce ? 0 : 1)
  const clipPath = useWipe(progress)
  useEffect(() => {
    if (!enter || reduce) return undefined
    const wipe = animate(progress, 1, { duration: 0.9, ease: 'easeInOut', onComplete: onShown })
    return () => wipe.stop()
  }, [])
  return (
    <>
      <motion.img src={src} alt={alt} style={{ clipPath }} />
      <Edge progress={progress} />
    </>
  )
}

// Photos are never see-through: each pixel shows either the old picture or the new one.
// wipeFirst: also wipe in the very first picture (when it appears over something else)
export function Furnished({ src, name, wipeFirst = false }) {
  const next = useRef(0)
  const [stack, setStack] = useState([{ id: 0, src, name }])
  useEffect(() => {
    setStack((s) => (s[s.length - 1].src === src ? s : [...s, { id: ++next.current, src, name }]))
  }, [src, name])
  return stack.map((layer, i) => (
    <Layer key={layer.id} src={layer.src} alt={i === stack.length - 1 ? `${layer.name} furnished room` : ''} enter={wipeFirst || layer.id > 0}
      // once a style covers the whole picture, the ones underneath can go
      onShown={() => setStack((s) => s.slice(Math.max(s.findIndex((x) => x.id === layer.id), 0)))} />
  ))
}

export function RoomHeader({ c, styles, selected, onSelect, locked, hint }) {
  return (
    <header>
      <p className="kicker">{c.kicker}</p><h2>{c.title} <em>{c.accent}</em></h2><p className="muted">{c.text}</p>
      <div className="switch" role="tablist" aria-label="Room style">
        {styles.map((s, i) => (
          <button key={s.name + i} role="tab" aria-selected={i === selected} className={i === selected ? 'on' : ''} disabled={locked}
            title={locked ? 'Available once the room is furnished' : undefined} onClick={() => onSelect(i)}>{s.name}</button>
        ))}
      </div>
      {hint}
    </header>
  )
}

export function ShopLook({ c, style, parse }) {
  const { products, addToCart } = useStore()
  const pieces = parse(style.products, products)
  if (!pieces.length) return null
  return (
    <section className="look" aria-live="polite">
      <p className="kicker">{style.name} look</p>
      <h3 className="look-title">{c.shop_title || 'Shop this look'}</h3>
      {c.shop_note && <p className="muted small">{c.shop_note}</p>}
      <ul className="look-grid">
        {pieces.map(({ product: p, color }) => (
          <li key={p.id} className="card">
            <Link to={`/product/${p.slug}`} className="card-link">
              <ProductPicture p={p} color={color} />
              <h4>{p.name}</h4>
            </Link>
            <p className="muted small">{color} · <b>{inr(p.sale_price)}</b>{p.offer_percent > 0 && <s> {inr(p.price)}</s>}</p>
            <button className="btn small" disabled={!p.stock} aria-label={`Add ${p.name} to cart`} onClick={() => addToCart(p.id, color)}>
              {p.stock ? 'Add to cart' : 'Sold out'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
