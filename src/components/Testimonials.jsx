// Review cards in a grid. They fade up one after another on scroll; no movement under reduced motion.
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useStore } from '../store'
import { Reveal } from './ui'

const TONES = ['green', 'terracotta', 'gold', 'sage']
const initials = (name) => (name || '').split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?'

function Card({ t, n }) {
  const reduce = useReducedMotion()
  return (
    <motion.li className="quote" initial={reduce ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.6, delay: (n % 3) * 0.12, ease: [0.22, 1, 0.36, 1] }}>
      <div className="who">
        {t.photo_url
          ? <img className="avatar" src={t.photo_url} alt="" loading="lazy" />
          : <span className={`avatar ${TONES[n % TONES.length]}`} aria-hidden="true">{initials(t.name)}</span>}
        <div>
          <b>{t.name}</b>
          {t.role && <small>{t.role}</small>}
          <p className="stars" role="img" aria-label={`${t.rating} out of 5 stars`}>{'★'.repeat(t.rating)}<span>{'★'.repeat(Math.max(5 - t.rating, 0))}</span></p>
        </div>
      </div>
      <blockquote><p>{t.quote}</p></blockquote>
      {t.product && <p className="small muted">Reviewed: <Link className="link" to={`/product/${t.product.slug}`}>{t.product.name}</Link></p>}
      {t.verified ? <span className="tag verified">Verified buyer</span> : t.is_sample && <span className="tag">Sample review</span>}
    </motion.li>
  )
}

export default function Testimonials({ c }) {
  const { site } = useStore()
  const list = site?.testimonials || []
  if (!list.length) return null
  // a cream veil keeps the text readable over any background photo
  const background = c.image ? { backgroundImage: `linear-gradient(#f7f1e6d9, #f7f1e6d9), url("${c.image}")` } : undefined
  return (
    <section className="block testimonials" style={background}>
      <Reveal className="t-head">
        {c.kicker && <p className="t-kicker">{c.kicker}</p>}
        <h2>{c.title} {c.accent && <em>{c.accent}</em>}</h2>
        <svg className="t-leaf" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21c-5-2-7-7-6-13 4 1 6 4 6 8 0-4 2-7 6-8 1 6-1 11-6 13Z" fill="currentColor" />
        </svg>
      </Reveal>
      <ul className="quotes">{list.map((t, n) => <Card key={n} t={t} n={n} />)}</ul>
    </section>
  )
}
