import { Link } from 'react-router-dom'
import { motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import Thumb from '../three/Thumb'
import { inr } from '../api'
import { useStore } from '../store'

export function CTA({ label, link, className = 'btn' }) {
  if (!label) return null
  if (!link || link.startsWith('/')) return <Link className={className} to={link || '/'}>{label}</Link>
  return <a className={className} href={link} target="_blank" rel="noopener noreferrer">{label}</a>
}

export function Head({ c, center }) {
  return (
    <Reveal className={center ? 'head center' : 'head'}>
      {c.kicker && <p className="kicker">{c.kicker}</p>}
      <h2>{c.title} {c.accent && <em>{c.accent}</em>}</h2>
    </Reveal>
  )
}

export function Reveal({ children, delay = 0, ...props }) {
  const reduce = useReducedMotion()
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }} {...props}>{children}</motion.div>
  )
}

export function Img({ src, alt = '', className = '', label }) {
  if (!src) return <div className={`ph ${className}`} role="img" aria-label={alt}><span>{label || 'NESTIQUE'}</span></div>
  return <img className={className} src={src} alt={alt} loading="lazy" />
}

export function ProductPicture({ p, color }) {
  const [first, second] = p.images || []
  // the 3D drawing is only a stand-in for products without a photo
  if (!first) return <Thumb shape={p.shape} color={color || p.colors?.[0]} alt={p.name} />
  return (
    <div className={`card-media ${second ? 'has-alt' : ''}`}>
      <img src={first.url} alt={first.alt || p.name} loading="lazy" />
      {second && <img className="alt" src={second.url} alt="" loading="lazy" />}
    </div>
  )
}

export function Price({ p }) {
  return (
    <span className="price">
      <b>{inr(p.sale_price)}</b>
      {p.offer_percent > 0 && <s>{inr(p.price)}</s>}
    </span>
  )
}

export function ProductCard({ p }) {
  const { addToCart } = useStore()
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotateX = useTransform(y, [-0.5, 0.5], [3, -3])
  const rotateY = useTransform(x, [-0.5, 0.5], [-3, 3])
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - r.left) / r.width - 0.5)
    y.set((e.clientY - r.top) / r.height - 0.5)
  }
  return (
    <motion.article className="card" onMouseMove={reduce ? undefined : move} onMouseLeave={() => { x.set(0); y.set(0) }}
      style={reduce ? undefined : { rotateX, rotateY, transformPerspective: 900 }} whileHover={reduce ? undefined : { y: -10 }}
      initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
      <Link to={`/product/${p.slug}`} className="card-link">
        {p.offer_percent > 0 && <span className="badge">-{p.offer_percent}%</span>}
        <ProductPicture p={p} />
        <h3>{p.name}</h3>
        <p className="muted small">{p.category}{p.room && ` · ${p.room}`}</p>
      </Link>
      <div className="card-foot">
        <Price p={p} />
        {p.stock > 0
          ? <button className="icon-btn" aria-label={`Add ${p.name} to cart`} onClick={() => addToCart(p.id, p.colors?.[0])}>+</button>
          : <span className="warn small">Sold out</span>}
      </div>
    </motion.article>
  )
}

export function Skeleton({ count = 4 }) {
  return <div className="grid">{Array.from({ length: count }, (_, i) => <div key={i} className="card skeleton" />)}</div>
}

export function Toast() {
  const { toast } = useStore()
  return toast && (
    <motion.div key={toast.id} className={`toast ${toast.kind}`} role="status" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      {toast.text}
    </motion.div>
  )
}

export function Timeline({ events }) {
  return (
    <ol className="timeline">
      {events.map((e, i) => (
        <li key={i}><b>{e.label}</b>{e.location && <span> · {e.location}</span>}
          <small>{new Date(e.created).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</small>
          {e.note && <p>{e.note}</p>}</li>
      ))}
    </ol>
  )
}
