import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { api, inr } from '../api'
import { useStore } from '../store'
import Story from '../three/Story'
import Showcase, { featuredGrid, pickGallery } from '../three/Showcase'
import FurnishRoom from '../three/FurnishRoom'
import { CTA, Head, Img, ProductCard, Reveal, Skeleton } from './ui'
import Testimonials from './Testimonials'
import ErrorBoundary from './ErrorBoundary'

function Hero({ c }) {
  const slides = Array.isArray(c.slides) && c.slides.length ? c.slides : [{}]
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (slides.length < 2) return
    const t = setTimeout(() => setI((i + 1) % slides.length), 7000)
    return () => clearTimeout(t)
  }, [i, slides.length])
  // fetch every slide photo early so the cross-fade never shows an empty frame
  useEffect(() => { Array.isArray(c.slides) && c.slides.forEach((x) => { if (x?.image) new Image().src = x.image }) }, [c.slides])
  const n = i % slides.length
  const s = slides[n] || {}
  return (
    <section className="hero">
      <AnimatePresence initial={false}>
        <motion.div key={n} className="hero-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }}>
          {s.image && (
            <motion.img src={s.image} alt={`${s.title || ''} ${s.accent || ''}`.trim()} initial={{ scale: 1 }}
              animate={{ scale: reduce ? 1 : 1.12 }} transition={{ duration: 9, ease: 'linear' }}
              onError={(e) => { e.currentTarget.style.display = 'none' }} />
          )}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence mode="wait">
        <motion.div key={n} className="hero-copy" initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
          {s.kicker && <p className="kicker">{s.kicker}</p>}
          <h1>{s.title} <em>{s.accent}</em></h1>
          <p className="lead">{s.text}</p>
          <CTA label={s.cta_label} link={s.cta_link} />
        </motion.div>
      </AnimatePresence>
      {slides.length > 1 && (
        <div className="dots">{slides.map((_, n) => <button key={n} aria-label={`Slide ${n + 1}`} className={n === i ? 'on' : ''} onClick={() => setI(n)} />)}</div>
      )}
    </section>
  )
}

function Featured({ c }) {
  const { products } = useStore()
  const list = featuredGrid(products ?? [], c.limit)
  return (
    <section className="block">
      <div className="head-row"><Head c={c} /><CTA label={c.cta_label} link={c.cta_link} className="link" /></div>
      {products.length ? <div className="grid featured">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <Skeleton />}
    </section>
  )
}

function Categories({ c }) {
  const { categories, products } = useStore()
  return (
    <section className="block tint">
      <Head c={c} />
      <div className="cats">
        {(categories ?? []).filter((k) => k.count).map((k, n) => {
          // a category without its own image borrows a product photo
          const image = k.image_url || (products ?? []).find((x) => x.category_slug === k.slug && x.images?.length)?.images[0]?.url
          return (
            <Reveal key={k.slug} delay={n * 0.05} className="cat-cell">
              <Link to={`/shop?category=${k.slug}`} className="cat">
                <Img src={image} alt={k.name} label={k.name} />
                <span>{k.name}<small>{k.count} {k.count === 1 ? 'piece' : 'pieces'}</small></span>
              </Link>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}

function Offers({ c }) {
  const { offers } = useStore()
  if (!(offers ?? []).length && !c.note) return null
  return (
    <section className="block">
      <Head c={c} />
      <div className="offers">
        {(offers ?? []).map((o, n) => (
          <Reveal key={o.id} delay={n * 0.08} className="offer">
            {o.image_url && <img src={o.image_url} alt="" loading="lazy" />}
            <strong>{o.percent}% off</strong>
            <h3>{o.title}</h3>
            <p>{o.description}</p>
            {o.ends && <small>Ends {new Date(o.ends).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</small>}
            <Link className="link" to={o.category_slug ? `/shop?category=${o.category_slug}` : o.product_slug ? `/product/${o.product_slug}` : '/shop'}>Shop now →</Link>
          </Reveal>
        ))}
      </div>
      {c.note && <p className="note">{c.note}</p>}
    </section>
  )
}

function Gallery({ c, sections }) {
  const { products } = useStore()
  // everything already on this page in a "Featured" grid is left out
  const shown = (sections ?? []).filter((s) => s.kind === 'featured_products').flatMap((s) => featuredGrid(products, s.content?.limit))
  const items = pickGallery(products ?? [], c, shown)
  if ((products ?? []).length && !items.length) return null
  return (
    <section className="belt">
      <Head c={c} center />
      <Showcase items={items} hint={c.hint} />
    </section>
  )
}

function Features({ c }) {
  return (
    <section className="block">
      <Head c={c} />
      <div className="features">
        {(c.items || []).map((f, n) => (
          <Reveal key={n} delay={n * 0.08} className="feature"><span className="num">0{n + 1}</span><h3>{f.title}</h3><p>{f.text}</p></Reveal>
        ))}
      </div>
    </section>
  )
}

export function PostCard({ p }) {
  return (
    <Link to={`/blog/${p.slug}`} className="post-card">
      <Img src={p.cover_url} alt={p.title} className="cover" label="Journal" />
      <div>
        <p className="kicker">{new Date(p.published_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}{p.is_sample && ' · Sample'}</p>
        <h3>{p.title}</h3><p className="muted">{p.excerpt}</p>
      </div>
    </Link>
  )
}

function BlogLatest({ c }) {
  const [posts, setPosts] = useState(null)
  useEffect(() => { api('/blog').then((d) => setPosts(Array.isArray(d) ? d : [])).catch(() => setPosts([])) }, [])
  if (posts && !posts.length) return null
  return (
    <section className="block">
      <div className="head-row"><Head c={c} /><Link className="link" to="/blog">All articles →</Link></div>
      <div className="posts">{(posts || []).slice(0, c.limit || 3).map((p) => <PostCard key={p.slug} p={p} />)}</div>
    </section>
  )
}

function Banner({ c }) {
  return (
    <section className="banner" style={c.image ? { backgroundImage: `linear-gradient(90deg,#10231fee,#10231f88),url(${c.image})` } : undefined}>
      <Reveal><h2>{c.title} <em>{c.accent}</em></h2><p>{c.text}</p><CTA label={c.cta_label} link={c.cta_link} /></Reveal>
    </section>
  )
}

function ImageText({ c }) {
  return (
    <section className="block split">
      <Reveal><Img src={c.image} alt={c.title} className="split-img" label={c.title} /></Reveal>
      <Reveal delay={0.1}>
        {c.kicker && <p className="kicker">{c.kicker}</p>}
        <h2>{c.title} <em>{c.accent}</em></h2>
        <p className="lead dark">{c.text}</p>
        <CTA label={c.cta_label} link={c.cta_link} />
      </Reveal>
    </section>
  )
}

export function RichBody({ text }) {
  // blank line = new block; a line starting with "## " is a heading
  return (text || '').split(/\n\s*\n/).flatMap((block, i) => {
    const out = []
    let para = []
    const flush = () => { if (para.length) out.push(<p key={`${i}-${out.length}`}>{para.join(' ')}</p>); para = [] }
    block.split('\n').forEach((line) => {
      if (line.startsWith('## ')) { flush(); out.push(<h3 key={`${i}-${out.length}`}>{line.slice(3)}</h3>) } else if (line.trim()) para.push(line.trim())
    })
    flush()
    return out
  })
}

function RichText({ c }) {
  return <section className="block narrow"><h2>{c.title}</h2><RichBody text={c.body} /></section>
}

function ContactInfo({ c }) {
  const { site } = useStore()
  const s = site?.settings || {}
  return (
    <section className="block contact-info">
      <Head c={c} />
      <p className="lead dark">{c.text}</p>
      <div className="info-cards">
        {s.email && <div className="panel"><small>Email</small><a href={`mailto:${s.email}`}>{s.email}</a></div>}
        {s.phone && <div className="panel"><small>Phone</small><a href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a></div>}
        {s.address && <div className="panel"><small>Visit</small><p className="pre">{s.address}</p></div>}
        {c.hours && <div className="panel"><small>Hours</small><p>{c.hours}</p></div>}
      </div>
    </section>
  )
}

function ContactForm({ c }) {
  const [state, setState] = useState({ busy: false, done: false, error: '' })
  const send = async (e) => {
    e.preventDefault()
    setState({ busy: true, done: false, error: '' })
    try {
      await api('/contact', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) })
      e.target.reset()
      setState({ busy: false, done: true, error: '' })
    } catch (err) { setState({ busy: false, done: false, error: err.message }) }
  }
  return (
    <section className="block narrow">
      <form className="panel form" onSubmit={send}>
        <h3>{c.title}</h3>
        <input name="name" placeholder="Your name" required minLength={2} aria-label="Name" />
        <input name="email" type="email" placeholder="Email" required aria-label="Email" />
        <input name="subject" placeholder="Subject (optional)" aria-label="Subject" />
        <textarea name="message" rows={5} placeholder="How can we help?" required minLength={5} aria-label="Message" />
        {state.error && <p className="warn">{state.error}</p>}
        {state.done && <p className="ok">{c.success}</p>}
        <button className="btn" disabled={state.busy}>{state.busy ? 'Sending…' : c.button || 'Send'}</button>
      </form>
    </section>
  )
}

const KINDS = {
  hero: Hero, furnish_room: FurnishRoom, featured_products: Featured, categories: Categories, offers: Offers,
  product_gallery: Gallery, features: Features, testimonials: Testimonials, blog_latest: BlogLatest, cta_banner: Banner,
  image_text: ImageText, rich_text: RichText, contact_info: ContactInfo, contact_form: ContactForm,
  story_build: ({ c }) => <Story mode="build" c={c} />, story_layers: ({ c }) => <Story mode="explode" c={c} />,
}

// the hero shows at once, and the scroll scenes must stay unwrapped to remain sticky
const NO_REVEAL = ['hero', 'furnish_room', 'story_build', 'story_layers', 'testimonials'] // testimonials fade in card by card

export default function Sections({ sections }) {
  const all = Array.isArray(sections) ? sections : []
  // each section has its own safety net: one bad section is left out, the rest of the page still shows
  return all.map((s) => {
    const Comp = KINDS[s?.kind]
    if (!Comp) return null
    const c = s.content && typeof s.content === 'object' ? s.content : {}
    return (
      <ErrorBoundary key={s.id} quiet>
        {NO_REVEAL.includes(s.kind) ? <Comp c={c} /> : <Reveal><Comp c={c} sections={all} /></Reveal>}
      </ErrorBoundary>
    )
  })
}

export { inr }
